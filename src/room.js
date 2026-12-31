import { DurableObject } from 'cloudflare:workers';
import { CATEGORIES, PICK } from '../public/categories.js';
import { drawGame, remember } from './bank.js';

const TIMES = [60, 30]; // the team whose turn it is, then the other team
const CALL = 60;
const EACH = PICK / 2;
const IDLE = 6 * 60 * 60 * 1000;
const IDS = new Set(CATEGORIES.map((c) => c.id));
const clean = (text, max) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const plain = (s) =>
  s.normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640\u0300-\u036f\u0653-\u0655]/g, '').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').map((w) => w.replace(/^ال(?=..)/, '')).join(' ');
// Only a suggestion for the leaders; they have the last word.
export const looksRight = (given, answer) => {
  const g = plain(given ?? ''), a = answer.split(/[()،,]/).map(plain).filter(Boolean);
  return g.length > 1 && a.some((x) => x === g || (g.length > 3 && (` ${x} `.includes(` ${g} `) || ` ${g} `.includes(` ${x} `))));
};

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
      this.s = { group: clean(url.searchParams.get('group'), 6), phase: 'lobby', players: [], names: ['فريق صاد', 'فريق عين'], ready: [false, false], picks: [], game: null };
    }
    const known = this.s.players.find((p) => p.id === id);
    if (known) known.name = name;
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
  // The leader is the longest-standing member who is connected, so a team is never stuck.
  leader(team) {
    const members = this.s.players.filter((p) => p.team === team);
    return (members.find((p) => this.online(p.id)) ?? members[0])?.id;
  }

  async webSocketMessage(ws, raw) {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    const me = this.s?.players.find((p) => p.id === this.ctx.getTags(ws)[0]);
    if (!me || typeof m?.type !== 'string' || raw.length > 500) return;
    const move = this.moves[m.type];
    if (move && (await move.call(this, me, m, this.leader(me.team) === me.id)) !== false) await this.sync();
  }
  async webSocketClose(ws) {
    try { ws.close(); } catch { /* already closed */ }
    if (this.s) await this.sync();
  }

  moves = {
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
    // Both leaders have to be ready before the room moves on.
    async ready(me, _, leads) {
      const s = this.s, mine = s.picks.filter((p) => p.team === me.team).length;
      if (!leads || !['lobby', 'pick'].includes(s.phase) || (s.phase === 'pick' && mine < EACH)) return false;
      s.ready[me.team] = !s.ready[me.team];
      if (!s.ready[0] || !s.ready[1]) return;
      s.ready = [false, false];
      if (s.phase === 'lobby') s.phase = 'pick';
      else {
        const categories = s.picks.map((p) => p.id), questions = await drawGame(s.group, categories, this.env.DB);
        if (!questions) return;
        s.game = { categories, questions, turn: Math.random() < 0.5 ? 0 : 1, log: [], open: null, live: [] };
        s.phase = 'play';
      }
    },
    // Everyone in a team gets an equal share of its three picks.
    pick(me, { id }) {
      const s = this.s;
      if (s.phase !== 'pick' || !IDS.has(id) || s.ready[me.team]) return false;
      const at = s.picks.findIndex((p) => p.id === id);
      if (at >= 0) {
        if (s.picks[at].by !== me.id && !(s.picks[at].team === me.team && this.leader(me.team) === me.id)) return false;
        s.picks.splice(at, 1);
        return;
      }
      const team = s.picks.filter((p) => p.team === me.team);
      const members = s.players.filter((p) => p.team === me.team && this.online(p.id)).length;
      if (team.length >= EACH || team.filter((p) => p.by === me.id).length >= Math.ceil(EACH / Math.max(1, members))) return false;
      s.picks.push({ id, team: me.team, by: me.id });
    },
    async open(me, { id }, leads) {
      const g = this.s.game;
      if (!leads || !g || g.open || this.s.phase !== 'play' || g.turn !== me.team) return false;
      if (!g.questions.some((q) => q.id === id) || g.log.some((l) => l.id === id)) return false;
      g.open = { id, team: g.turn, phase: 0, endsAt: Date.now() + TIMES[0] * 1000, span: TIMES[0] * 1000, answers: [null, null], votes: [null, null], revealed: false };
      await remember(this.s.group, id, this.env.DB);
    },
    aid(me, { aid }, leads) {
      const g = this.s.game;
      if (!leads || !g || !['pit', 'two', 'call'].includes(aid)) return false;
      const mine = (a) => a[0] === me.team && a[1] === aid;
      if (g.live.some(mine) || g.log.some((l) => l.aids.some(mine))) return false;
      if (aid === 'pit' ? g.open || g.turn !== me.team : !g.open || g.open.revealed || g.open.team !== me.team) return false;
      g.live.push([me.team, aid]);
      if (aid === 'call') Object.assign(g.open, { endsAt: Date.now() + CALL * 1000, span: CALL * 1000 });
    },
    // A locked answer stays hidden from the other team until both have had their go.
    answer(me, { text, second }, leads) {
      const o = this.s.game?.open;
      if (!leads || !o || o.revealed || o.team !== me.team) return false;
      const two = this.s.game.live.some((a) => a[0] === me.team && a[1] === 'two');
      o.answers[me.team] = [clean(text, 60), two ? clean(second, 60) : ''].filter(Boolean);
      this.next();
    },
    // Points count only when both leaders choose the same result.
    vote(me, { win }, leads) {
      const g = this.s.game, o = g?.open;
      if (!leads || !o?.revealed || ![0, 1, -1].includes(win)) return false;
      o.votes[me.team] = win;
      if (o.votes[0] === null || o.votes[0] !== o.votes[1]) return;
      g.log.push({ id: o.id, win, turn: g.turn, aids: g.live });
      Object.assign(g, { live: [], open: null, turn: 1 - g.turn });
      if (g.log.length === g.questions.length) this.s.phase = 'result';
    },
    again(me, _, leads) {
      if (!leads || this.s.phase !== 'result') return false;
      Object.assign(this.s, { phase: 'pick', picks: [], game: null, ready: [false, false] });
    },
  };

  next() {
    const o = this.s.game.open;
    if (o.phase === 0) Object.assign(o, { phase: 1, team: 1 - o.team, endsAt: Date.now() + TIMES[1] * 1000, span: TIMES[1] * 1000 });
    else {
      const { answer } = this.s.game.questions.find((q) => q.id === o.id), first = this.s.game.turn;
      const right = (t) => o.answers[t]?.some((a) => looksRight(a, answer));
      Object.assign(o, { revealed: true, endsAt: null, hint: right(first) ? first : right(1 - first) ? 1 - first : -1 });
    }
  }

  async alarm() {
    const o = this.s?.game?.open;
    if (o && !o.revealed) {
      if (Date.now() < o.endsAt - 50) return this.ctx.storage.setAlarm(o.endsAt);
      this.next();
      return this.sync();
    }
    if (this.ctx.getWebSockets().length) return this.ctx.storage.setAlarm(Date.now() + IDLE);
    this.s = null;
    await this.ctx.storage.deleteAll();
  }

  // What one player may see: never an answer, or the other team's words, too early.
  view(id) {
    const s = this.s, me = s.players.find((p) => p.id === id), g = s.game, o = g?.open;
    const done = new Set(g?.log.map((l) => l.id));
    return {
      me: { id, team: me.team, leader: this.leader(me.team) === id },
      phase: s.phase, names: s.names, ready: s.ready, group: s.group,
      players: s.players.map((p) => ({ name: p.name, team: p.team, me: p.id === id, leader: this.leader(p.team) === p.id, online: this.online(p.id) })),
      picks: s.picks.map((p) => ({ id: p.id, team: p.team, mine: p.by === id })),
      game: g && {
        categories: g.categories, turn: g.turn, log: g.log, live: g.live,
        questions: g.questions.map(({ id: q, category, level, question, answer, image }) => {
          const open = o?.id === q;
          return { id: q, category, level, ...(open || done.has(q) ? { question, image } : {}), ...((open && o.revealed) || done.has(q) ? { answer } : {}) };
        }),
        open: o && {
          id: o.id, team: o.team, phase: o.phase, span: o.span, left: o.endsAt ? Math.max(0, o.endsAt - Date.now()) : 0, revealed: o.revealed, votes: o.votes, hint: o.hint,
          answers: o.answers.map((a, t) => (o.revealed || t === me.team ? a : a && [])),
        },
      },
    };
  }

  async sync() {
    await this.ctx.storage.put('state', this.s);
    const o = this.s.game?.open;
    await this.ctx.storage.setAlarm(o && !o.revealed ? o.endsAt : Date.now() + IDLE);
    for (const ws of this.ctx.getWebSockets()) {
      const [id] = this.ctx.getTags(ws);
      try { ws.send(JSON.stringify(this.view(id))); } catch { /* it is closing */ }
    }
  }
}
