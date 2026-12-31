import { DurableObject } from 'cloudflare:workers';
import { CATEGORIES, PICK } from '../public/categories.js';
import { drawGame, remember, stocked } from './bank.js';

const TIMES = [60, 30]; // the team whose turn it is, then the other team
const CALL = 60;
const WAIT = { pick: 60, leader: 30, start: 5, open: 45, vote: 30 }; // seconds before a missing player is passed over
const EACH = PICK / 2;
const IDLE = 6 * 60 * 60 * 1000;
const IDS = new Set(CATEGORIES.map((c) => c.id));
const clean = (text, max) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
// The referee. It alone knows the answers and the clock; devices only show what
// it sends them, and it ignores any move that is not that player's to make.
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.s = (await ctx.storage.get('state')) ?? null;
    });
  }

  async fetch(request) {
    const url = new URL(request.url), id = clean(url.searchParams.get('id'), 40), name = clean(url.searchParams.get('name'), 16) || 'لاعب';
    if (!/^[\w-]{8,40}$/.test(id)) return new Response('bad id', { status: 400 });
    if (!this.s) {
      if (url.searchParams.get('create') !== '1') return this.refuse('ما لقينا غرفة بهالرمز. تأكد منه.');
      this.s = { group: clean(url.searchParams.get('group'), 6), phase: 'lobby', players: [], names: ['فريق صاد', 'فريق عين'], ready: [false, false], pickers: [], stage: null, until: null, game: null };
    }
    const known = this.s.players.find((p) => p.id === id);
    if (known) Object.assign(known, { name, away: false });
    else {
      const size = (t) => this.s.players.filter((p) => p.team === t).length;
      this.s.players.push({ id, name, team: size(0) <= size(1) ? 0 : 1 });
    }
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server, [id]);
    await this.sync();
    return new Response(null, { status: 101, webSocket: client });
  }

  refuse(message) {
    const [client, server] = Object.values(new WebSocketPair());
    server.accept();
    server.send(JSON.stringify({ error: message }));
    server.close(4004, 'no room');
    return new Response(null, { status: 101, webSocket: client });
  }

  online(id) {
    return this.ctx.getWebSockets(id).some((ws) => ws.readyState === 1);
  }
  // Connected members come first, in the order they joined; whoever missed their move comes last.
  members(team) {
    const all = this.s.players.filter((p) => p.team === team), here = all.filter((p) => this.online(p.id));
    return [...here.filter((p) => !p.away), ...here.filter((p) => p.away), ...all.filter((p) => !this.online(p.id))];
  }
  leader(team) {
    return this.members(team)[0]?.id;
  }
  wait(seconds) {
    this.s.until = seconds ? Date.now() + seconds * 1000 : null;
  }
  // The leader did not move in time: the next one present takes over, if there is one.
  replaceLeader(team) {
    const [first, second] = this.members(team);
    if (!second || second.away || !this.online(second.id)) return false;
    this.s.players.find((p) => p.id === first.id).away = true;
    return true;
  }
  // Three members of each team, drawn at random, choose one category each.
  drawPickers() {
    const s = this.s;
    s.pickers = [0, 1].flatMap((team) => {
      const here = this.members(team).filter((p) => this.online(p.id) && !p.away), pool = here.length ? here : this.members(team);
      const order = pool.map((p) => ({ id: p.id, r: Math.random() })).sort((a, b) => a.r - b.r);
      return Array.from({ length: EACH }, (_, i) => ({ team, id: order[i % order.length].id, done: null }));
    });
    s.stage = 'pick';
    this.wait(WAIT.pick);
  }
  async startGame() {
    const s = this.s, categories = s.pickers.map((p) => p.done), questions = await drawGame(s.group, categories, this.env.DB);
    if (!questions) return this.drawPickers();
    s.game = { categories, questions, turn: Math.random() < 0.5 ? 0 : 1, log: [], open: null, live: [] };
    s.phase = 'play';
    this.wait(WAIT.open);
  }
  async openQuestion(id) {
    const g = this.s.game;
    g.open = { id, team: g.turn, phase: 0, endsAt: Date.now() + TIMES[0] * 1000, span: TIMES[0] * 1000, votes: [null, null], revealed: false };
    this.wait(0);
    await remember(this.s.group, id, this.env.DB);
  }
  settle(win) {
    const g = this.s.game;
    g.log.push({ id: g.open.id, win, turn: g.turn, aids: g.live });
    Object.assign(g, { live: [], open: null, turn: 1 - g.turn });
    if (g.log.length === g.questions.length) this.s.phase = 'result';
    this.wait(this.s.phase === 'result' ? 0 : WAIT.open);
  }
  // Someone's time to move ran out.
  async late() {
    const s = this.s, g = s.game;
    this.wait(0);
    if (s.phase === 'pick') {
      const missing = s.pickers.filter((p) => !p.done);
      if (s.stage === 'start') return this.startGame();
      if (s.stage === 'pick') {
        for (const p of missing) {
          const player = s.players.find((x) => x.id === p.id);
          if (player) player.away = true;
        }
        for (const p of missing) p.id = this.leader(p.team);
        s.stage = 'leader';
        return this.wait(WAIT.leader);
      }
      const free = (await stocked(s.group, this.env.DB)).filter((c) => !s.pickers.some((p) => p.done === c)).sort(() => Math.random() - 0.5);
      for (const p of missing) p.done = free.pop();
      s.stage = 'start';
      return this.wait(WAIT.start);
    }
    if (s.phase !== 'play') return;
    if (g.open) {
      // One leader answered and the other is missing: that answer stands. If they
      // still disagree, nobody scores.
      const [a, b] = g.open.votes;
      for (const t of [0, 1]) if (g.open.votes[t] === null) this.replaceLeader(t);
      return this.settle(a === null || b === null ? a ?? b ?? -1 : -1);
    }
    if (this.replaceLeader(g.turn)) return this.wait(WAIT.open);
    const left = g.questions.filter((q) => !g.log.some((l) => l.id === q.id));
    return this.openQuestion(left[Math.floor(Math.random() * left.length)].id);
  }

  async webSocketMessage(ws, raw) {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    const me = this.s?.players.find((p) => p.id === this.ctx.getTags(ws)[0]);
    if (!me || typeof m?.type !== 'string' || raw.length > 500) return;
    // Any move means they are back.
    const back = me.away;
    me.away = false;
    const move = this.moves[m.type];
    if (back) await this.sync();
    if (move && (await move.call(this, me, m, this.leader(me.team) === me.id)) !== false) await this.sync();
  }
  async webSocketClose(ws) {
    try { ws.close(); } catch { /* already closed */ }
    if (!this.s) return;
    // A category chooser who leaves hands over at once to someone who is here.
    if (this.s.phase === 'pick') {
      for (const p of this.s.pickers) {
        if (p.done || this.online(p.id)) continue;
        const busy = (id) => this.s.pickers.filter((x) => x.id === id).length;
        const next = this.members(p.team).filter((x) => this.online(x.id) && !x.away).sort((a, b) => busy(a.id) - busy(b.id))[0];
        if (next) p.id = next.id;
      }
    }
    await this.sync();
  }

  moves = {
    back() {},
    team(me, { team }) {
      if (this.s.phase !== 'lobby' || ![0, 1].includes(team)) return false;
      // Joining last keeps the leader who was already there.
      this.s.players = [...this.s.players.filter((p) => p !== me), { ...me, team }];
      this.s.ready = [false, false];
    },
    name(me, { name }, leads) {
      if (!leads || this.s.game) return false;
      this.s.names[me.team] = clean(name, 18) || ['فريق صاد', 'فريق عين'][me.team];
    },
    // One leader says ready, the other answers, and everyone goes in together.
    ready(me, _, leads) {
      const s = this.s;
      if (!leads || s.phase !== 'lobby') return false;
      s.ready[me.team] = !s.ready[me.team];
      if (!s.ready[0] || !s.ready[1]) return;
      s.ready = [false, false];
      s.phase = 'pick';
      this.drawPickers();
    },
    pick(me, { id }) {
      const s = this.s;
      if (s.phase !== 'pick' || s.stage === 'start' || !IDS.has(id)) return false;
      const taken = s.pickers.find((p) => p.done === id);
      if (taken) {
        if (taken.id !== me.id) return false;
        taken.done = null;
        return;
      }
      const slot = s.pickers.find((p) => p.id === me.id && !p.done);
      if (!slot) return false;
      slot.done = id;
      if (s.pickers.every((p) => p.done)) {
        s.stage = 'start';
        this.wait(WAIT.start);
      }
    },
    async open(me, { id }, leads) {
      const g = this.s.game;
      if (!leads || !g || g.open || this.s.phase !== 'play' || g.turn !== me.team) return false;
      if (!g.questions.some((q) => q.id === id) || g.log.some((l) => l.id === id)) return false;
      await this.openQuestion(id);
    },
    aid(me, { aid }, leads) {
      const g = this.s.game;
      if (!leads || !g || !['pit', 'block', 'two', 'call'].includes(aid)) return false;
      const mine = (a) => a[0] === me.team && a[1] === aid;
      if (g.live.some(mine) || g.log.some((l) => l.aids.some(mine))) return false;
      if (aid === 'pit' || aid === 'block' ? g.open || g.turn !== me.team : !g.open || g.open.revealed || g.open.team !== me.team) return false;
      g.live.push([me.team, aid]);
      if (aid === 'call') Object.assign(g.open, { endsAt: Date.now() + CALL * 1000, span: CALL * 1000 });
    },
    // Answers are spoken. The team being asked either hands over or shows the answer.
    pass(me, _, leads) {
      const o = this.s.game?.open;
      if (!leads || !o || o.revealed || o.phase !== 0 || o.team !== me.team) return false;
      this.next();
    },
    reveal(me, _, leads) {
      const o = this.s.game?.open;
      if (!leads || !o || o.revealed || o.team !== me.team) return false;
      this.reveal();
    },
    // Points count only when both leaders choose the same result.
    vote(me, { win }, leads) {
      const g = this.s.game, o = g?.open;
      if (!leads || !o?.revealed || ![0, 1, -1].includes(win)) return false;
      o.votes[me.team] = win;
      if (o.votes[0] === null || o.votes[0] !== o.votes[1]) return;
      this.settle(win);
    },
    again(me, _, leads) {
      if (!leads || this.s.phase !== 'result') return false;
      Object.assign(this.s, { phase: 'pick', game: null, ready: [false, false] });
      this.drawPickers();
    },
  };

  reveal() {
    Object.assign(this.s.game.open, { revealed: true, endsAt: null });
    this.wait(WAIT.vote);
  }
  next() {
    const o = this.s.game.open;
    if (o.phase === 0) Object.assign(o, { phase: 1, team: 1 - o.team, endsAt: Date.now() + TIMES[1] * 1000, span: TIMES[1] * 1000 });
    else this.reveal();
  }

  async alarm() {
    const o = this.s?.game?.open;
    if (o && !o.revealed) {
      if (Date.now() < o.endsAt - 50) return this.ctx.storage.setAlarm(o.endsAt);
      this.next();
      return this.sync();
    }
    if (this.ctx.getWebSockets().length) {
      if (this.s?.until && Date.now() >= this.s.until - 50) await this.late();
      return this.s && this.sync();
    }
    this.s = null;
    await this.ctx.storage.deleteAll();
  }

  // What a device is sent: never a question before it opens, or an answer before it is shown.
  view(id) {
    const s = this.s, me = s.players.find((p) => p.id === id), g = s.game, o = g?.open;
    const done = new Set(g?.log.map((l) => l.id));
    return {
      me: { id, team: me.team, leader: this.leader(me.team) === id, away: Boolean(me.away) },
      wait: s.until ? Math.max(0, s.until - Date.now()) : null, stage: s.stage,
      phase: s.phase, names: s.names, ready: s.ready, group: s.group,
      players: s.players.map((p) => ({ name: p.name, team: p.team, me: p.id === id, leader: this.leader(p.team) === p.id, online: this.online(p.id), away: Boolean(p.away) })),
      picks: s.pickers.filter((p) => p.done).map((p) => ({ id: p.done, team: p.team, mine: p.id === id })),
      choosing: s.phase === 'pick' ? s.pickers.filter((p) => !p.done).map((p) => ({ team: p.team, me: p.id === id, name: s.players.find((x) => x.id === p.id)?.name })) : [],
      game: g && {
        categories: g.categories, turn: g.turn, log: g.log, live: g.live,
        questions: g.questions.map(({ id: q, category, level, question, answer, image }) => {
          const open = o?.id === q;
          return { id: q, category, level, ...(open || done.has(q) ? { question, image } : {}), ...((open && o.revealed) || done.has(q) ? { answer } : {}) };
        }),
        open: o && {
          id: o.id, team: o.team, phase: o.phase, span: o.span, left: o.endsAt ? Math.max(0, o.endsAt - Date.now()) : 0, revealed: o.revealed, votes: o.votes,
        },
      },
    };
  }

  async sync() {
    await this.ctx.storage.put('state', this.s);
    const o = this.s.game?.open;
    await this.ctx.storage.setAlarm(o && !o.revealed ? o.endsAt : (this.ctx.getWebSockets().length && this.s.until) || Date.now() + IDLE);
    for (const ws of this.ctx.getWebSockets()) {
      const [id] = this.ctx.getTags(ws);
      try { ws.send(JSON.stringify(this.view(id))); } catch { /* it is closing */ }
    }
  }
}
