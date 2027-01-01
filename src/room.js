import { DurableObject } from 'cloudflare:workers';
import { AIDS, FINAL, HELPS, respun, spins, unused, WHEEL } from '../public/aids.js';
import { CATEGORIES, PICK } from '../public/categories.js';
import { drawGame, remember, report, stocked } from './bank.js';

const TIMES = [60, 30]; // the team whose turn it is, then the other team
const CALL = 60;
const WAIT = { pick: 60, leader: 30, start: 5, idle: 180 }; // seconds before a missing player is passed over
const EACH = PICK / 2;
const IDLE = 6 * 60 * 60 * 1000;
const IDS = new Set(CATEGORIES.map((c) => c.id));
const NAMES = ['الفريق الأول', 'الفريق الثاني'];
const clean = (text, max) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

// Keeps every device in a room on the same screen. Whoever made the room leads it
// and runs the game; the server keeps the clock, the draw and the answers.
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.s = (await ctx.storage.get('room')) ?? null;
      if (this.s) this.s.helps ??= [0, 1].map(() => ['pit', 'two', 'call']); // a room opened before helps were chosen
    });
  }

  async fetch(request) {
    const url = new URL(request.url), id = clean(url.searchParams.get('id'), 40), name = clean(url.searchParams.get('name'), 16) || 'لاعب';
    if (!/^[\w-]{8,40}$/.test(id)) return new Response('bad id', { status: 400 });
    if (!this.s) {
      if (url.searchParams.get('create') !== '1') return this.refuse('ما لقينا غرفة بهالرمز. تأكد منه.');
      this.s = { group: clean(url.searchParams.get('group'), 6), host: id, phase: 'lobby', players: [], names: [...NAMES], helps: [[], []], slots: [], stage: null, until: null, game: null };
    }
    const known = this.s.players.find((p) => p.id === id);
    if (known) Object.assign(known, { name, away: false });
    else {
      const size = (t) => this.s.players.filter((p) => p.team === t).length;
      this.s.players.push({ id, name, team: size(0) <= size(1) ? 0 : 1, away: false });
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
  here(p) {
    return !p.away && this.online(p.id);
  }
  // The room's maker leads. While they are gone, the first player to have joined stands in.
  leader() {
    const { host, players } = this.s, order = [...players.filter((p) => p.id === host), ...players.filter((p) => p.id !== host)];
    return (order.find((p) => this.here(p)) ?? order.find((p) => this.online(p.id)) ?? order[0]).id;
  }
  wait(seconds) {
    this.s.until = seconds ? Date.now() + seconds * 1000 : null;
  }

  async webSocketMessage(ws, raw) {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    const me = this.s?.players.find((p) => p.id === this.ctx.getTags(ws)[0]);
    if (!me || typeof m?.type !== 'string' || raw.length > 500) return;
    const back = me.away;
    me.away = false; // any move means they are back
    const leads = this.leader() === me.id, move = Object.hasOwn(this.moves, m.type) ? this.moves[m.type] : null;
    const done = move && (await move.call(this, me, m, leads)) !== false;
    if (done && leads && this.s.game) this.wait(WAIT.idle);
    if (done || back) await this.sync();
  }
  async webSocketClose(ws) {
    try { ws.close(); } catch { /* already closed */ }
    if (!this.s) return;
    // A category chooser who leaves hands over at once to a teammate who is here.
    for (const slot of this.s.phase === 'pick' ? this.s.slots : []) {
      if (slot.done || this.online(slot.id)) continue;
      const load = (id) => this.s.slots.filter((x) => x.id === id).length;
      const next = this.s.players.filter((p) => p.team === slot.team && this.here(p)).sort((a, b) => load(a.id) - load(b.id))[0];
      slot.id = next?.id ?? this.leader();
    }
    await this.sync();
  }

  // Three members of each team, drawn at random, choose one category each.
  drawSlots() {
    this.s.slots = [0, 1].flatMap((team) => {
      const all = this.s.players.filter((p) => p.team === team), present = all.filter((p) => this.here(p));
      const order = (present.length ? present : all).map(({ id }) => ({ id, r: Math.random() })).sort((a, b) => a.r - b.r);
      return Array.from({ length: EACH }, (_, i) => ({ team, id: order[i % order.length].id, done: null }));
    });
    Object.assign(this.s, { phase: 'pick', stage: 'pick', game: null });
    this.wait(WAIT.pick);
  }
  async startGame() {
    const categories = this.s.slots.map((x) => x.done), questions = await drawGame(this.s.group, categories, this.env.DB);
    if (!questions) return this.drawSlots();
    for (const p of this.s.players) p.away = false; // missing a pick does not count against anyone now
    Object.assign(this.s, { phase: 'play', game: { categories, questions, turn: Math.random() < 0.5 ? 0 : 1, log: [], open: null, live: [], helps: this.s.helps } });
    this.wait(WAIT.idle);
  }

  moves = {
    back() {},
    team(me, { team }) {
      if (this.s.phase !== 'lobby' || ![0, 1].includes(team)) return false;
      me.team = team;
    },
    name(me, { team, name }, leads) {
      if (!leads || this.s.phase !== 'lobby' || ![0, 1].includes(team)) return false;
      this.s.names[team] = clean(name, 18) || NAMES[team];
    },
    help(me, { team, aid }, leads) {
      if (this.s.phase !== 'lobby' || ![0, 1].includes(team) || !Object.hasOwn(AIDS, aid) || (!leads && me.team !== team)) return false;
      const mine = this.s.helps[team], i = mine.indexOf(aid);
      if (i >= 0) mine.splice(i, 1);
      else if (mine.length < HELPS) mine.push(aid);
      else return false;
    },
    start(me, _, leads) {
      if (!leads || this.s.phase !== 'lobby' || ![0, 1].every((t) => this.s.players.some((p) => p.team === t) && this.s.helps[t].length === HELPS)) return false;
      this.drawSlots();
    },
    pick(me, { id }) {
      const s = this.s;
      if (s.phase !== 'pick' || s.stage === 'start' || !IDS.has(id)) return false;
      const taken = s.slots.find((x) => x.done === id);
      if (taken) {
        if (taken.id !== me.id) return false;
        taken.done = null;
        return;
      }
      const slot = s.slots.find((x) => x.id === me.id && !x.done);
      if (!slot) return false;
      slot.done = id;
      if (s.slots.every((x) => x.done)) {
        s.stage = 'start';
        this.wait(WAIT.start);
      }
    },
    async open(me, { id }, leads) {
      const g = this.s.game;
      if (!leads || this.s.phase !== 'play' || g.open || !g.questions.some((q) => q.id === id) || g.log.some((l) => l.id === id)) return false;
      g.open = { id, team: g.turn, phase: 0, revealed: false, paused: false };
      this.clock(TIMES[0]);
      await remember(this.s.group, id, this.env.DB);
    },
    // A help is pressed so that everyone sees it is used. Only a player of that team or the leader can.
    aid(me, { aid }, leads) {
      if (this.s.phase !== 'play' || !Object.hasOwn(AIDS, aid)) return false;
      const g = this.s.game, o = g.open, before = AIDS[aid].when === 'board';
      if ((before ? o : !o || o.revealed)) return false;
      const team = before ? g.turn : o.team, mine = (a) => a[0] === team && a[1] === aid;
      if (!leads && me.team !== team) return false;
      if ((g.helps && !g.helps[team].includes(aid)) || g.log.some((l) => l.aids.some(mine))) return false;
      const i = g.live.findIndex(mine);
      if (i >= 0) {
        if (FINAL.has(aid)) return false;
        g.live.splice(i, 1);
        return;
      }
      const spun = aid === 'roulette' && WHEEL[Math.floor(Math.random() * WHEEL.length)].id;
      g.live.push(spun ? [team, aid, spun] : [team, aid]);
      if (spun === 'skip') Object.assign(g, { turn: 1 - team, live: spins(g.live) });
      if (aid === 'call') this.clock(CALL);
    },
    async report(me, { reason }) {
      const o = this.s.game?.open;
      if (o?.revealed) await report(this.s.group, o.id, reason, this.env.DB);
      return false;
    },
    // The question was opened by mistake: back to the board, same turn, still there to choose.
    unopen(me, _, leads) {
      const g = this.s.game;
      if (!leads || !g?.open || g.open.revealed) return false;
      Object.assign(g, { open: null, live: unused(g.live) });
    },
    pause(me, _, leads) {
      const o = this.s.game?.open;
      if (!leads || !o || o.revealed) return false;
      if (o.paused) Object.assign(o, { paused: false, endsAt: Date.now() + o.left });
      else Object.assign(o, { paused: true, left: this.left(o), endsAt: null });
    },
    pass(me, _, leads) {
      const o = this.s.game?.open;
      if (!leads || !o || o.revealed || o.phase !== 0) return false;
      this.pass();
    },
    reveal(me, _, leads) {
      const o = this.s.game?.open;
      if (!leads || !o || o.revealed) return false;
      Object.assign(o, { revealed: true, endsAt: null });
    },
    award(me, { win }, leads) {
      const g = this.s.game;
      if (!leads || !g?.open?.revealed || ![0, 1, -1].includes(win)) return false;
      g.log.push({ id: g.open.id, win, turn: g.turn, aids: g.live });
      Object.assign(g, { live: [], open: null, turn: 1 - g.turn });
      if (g.log.length === g.questions.length) this.s.phase = 'result';
    },
    undo(me, _, leads) {
      const g = this.s.game;
      if (!leads || this.s.phase !== 'play' || g.open || !g.log.length) return false;
      const last = g.log.pop();
      Object.assign(g, { turn: last.turn, live: respun(last.aids, g.live) });
    },
    finish(me, _, leads) {
      if (!leads || this.s.phase !== 'play' || this.s.game.open) return false;
      this.s.phase = 'result';
    },
    again(me, _, leads) {
      if (!leads || this.s.phase !== 'result') return false;
      this.drawSlots();
    },
  };

  clock(seconds) {
    Object.assign(this.s.game.open, { endsAt: Date.now() + seconds * 1000, span: seconds * 1000, paused: false });
  }
  left(o) {
    return o.paused ? o.left : o.endsAt ? Math.max(0, o.endsAt - Date.now()) : 0;
  }
  pass() {
    const o = this.s.game.open;
    Object.assign(o, { phase: 1, team: 1 - o.team });
    this.clock(TIMES[1]);
  }

  // Someone's time to move ran out.
  async late() {
    const s = this.s;
    this.wait(0);
    if (s.phase === 'pick') {
      if (s.stage === 'start') return this.startGame();
      const missing = s.slots.filter((x) => !x.done);
      if (s.stage === 'pick') {
        for (const x of missing) s.players.find((p) => p.id === x.id).away = true;
        for (const x of missing) x.id = this.leader();
        s.stage = 'leader';
        return this.wait(WAIT.leader);
      }
      const free = (await stocked(s.group, this.env.DB)).filter((c) => !s.slots.some((x) => x.done === c)).sort(() => Math.random() - 0.5);
      for (const x of missing) x.done = free.pop();
      s.stage = 'start';
      return this.wait(WAIT.start);
    }
    // A silent leader is replaced, as long as someone else is here to lead.
    if (s.phase === 'play' && s.players.filter((p) => this.here(p)).length > 1) s.players.find((p) => p.id === this.leader()).away = true;
    this.wait(WAIT.idle);
  }

  due() {
    const o = this.s.game?.open;
    const times = [o && !o.revealed && o.phase === 0 ? o.endsAt : null, this.ctx.getWebSockets().length ? this.s.until : null].filter(Boolean);
    return times.length ? Math.min(...times) : Date.now() + IDLE;
  }
  async alarm() {
    if (!this.s) return;
    const now = Date.now() + 50, o = this.s.game?.open;
    if (!this.ctx.getWebSockets().length && !(o && !o.revealed && o.phase === 0 && o.endsAt)) {
      this.s = null;
      return this.ctx.storage.deleteAll();
    }
    if (o && !o.revealed && o.phase === 0 && o.endsAt && now >= o.endsAt) this.pass();
    else if (this.s.until && now >= this.s.until) await this.late();
    await this.sync();
  }

  // What a device is sent: never a question before it opens, or an answer before it is shown.
  view(id) {
    const s = this.s, me = s.players.find((p) => p.id === id), g = s.game, o = g?.open, leader = this.leader();
    const done = new Set(g?.log.map((l) => l.id));
    return {
      me: { team: me.team, leader: leader === id, away: me.away },
      leader: s.players.find((p) => p.id === leader).name,
      phase: s.phase, stage: s.stage, names: s.names, helps: s.helps, group: s.group,
      wait: s.phase === 'pick' && s.until ? Math.max(0, s.until - Date.now()) : null,
      players: s.players.map((p, i) => ({ key: i, name: p.name, team: p.team, me: p.id === id, leader: p.id === leader, online: this.online(p.id), away: p.away })),
      picks: s.slots.filter((x) => x.done).map((x) => ({ id: x.done, team: x.team })),
      choosing: s.phase === 'pick' ? s.slots.filter((x) => !x.done).map((x) => ({ team: x.team, me: x.id === id, name: s.players.find((p) => p.id === x.id).name })) : [],
      game: g && {
        categories: g.categories, turn: g.turn, log: g.log, live: g.live, helps: g.helps,
        questions: g.questions.map(({ id: q, category, level, question, answer, image, proof }) => {
          const open = o?.id === q;
          return { id: q, category, level, ...(open || done.has(q) ? { question, image } : {}), ...((open && o.revealed) || done.has(q) ? { answer, proof } : {}) };
        }),
        open: o && { id: o.id, team: o.team, phase: o.phase, span: o.span, left: this.left(o), paused: o.paused, revealed: o.revealed },
      },
    };
  }

  async sync() {
    await this.ctx.storage.put('room', this.s);
    await this.ctx.storage.setAlarm(this.due());
    for (const ws of this.ctx.getWebSockets()) {
      try { ws.send(JSON.stringify(this.view(this.ctx.getTags(ws)[0]))); } catch { /* it is closing */ }
    }
  }
}
