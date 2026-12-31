import { CATEGORIES, LEVELS, PICK } from '../public/categories.js';
import { QUESTIONS } from './questions.js';

const IDS = new Set(CATEGORIES.map((c) => c.id));
const KNOWN = new Set(QUESTIONS.map((q) => q.id));
const GROUP = /^[A-HJ-NP-Z2-9]{6}$/;
const json = (data, status = 200) =>
  Response.json(data, { status, headers: { 'cache-control': 'no-store' } });
const bad = (error) => json({ error }, 400);
const pool = (category, level) => QUESTIONS.filter((q) => q.category === category && q.level === level);

async function history(group, db) {
  const { results } = await db.prepare('SELECT question_id, played_at FROM plays WHERE group_code = ?').bind(group).all();
  return new Map(results.map((r) => [r.question_id, r.played_at]));
}

// How many full games each category still has without a repeat.
async function categories(url, db) {
  const group = url.searchParams.get('group') ?? '';
  if (!GROUP.test(group)) return bad('invalid group');
  const seen = await history(group, db);
  const games = (c) => Math.min(...LEVELS.map((l) => Math.floor(pool(c, l).filter((q) => !seen.has(q.id)).length / 2)));
  return json({ categories: CATEGORIES.map(({ id }) => ({ id, games: games(id) })) });
}

// Two questions per level per category. Unopened ones come first; once a
// category runs out, the ones opened longest ago come back.
async function newGame(body, db) {
  const { group, categories: picked } = body;
  if (!GROUP.test(group ?? '')) return bad('invalid group');
  if (!Array.isArray(picked) || picked.length !== PICK || new Set(picked).size !== PICK || !picked.every((c) => IDS.has(c)))
    return bad('invalid categories');
  const seen = await history(group, db);
  const draw = (c, l) =>
    pool(c, l)
      .map((q) => ({ q, at: seen.get(q.id) ?? 0, r: Math.random() }))
      .sort((a, b) => a.at - b.at || a.r - b.r)
      .slice(0, 2)
      .map(({ q }) => q);
  return json({ questions: picked.flatMap((c) => LEVELS.flatMap((l) => draw(c, l))) });
}

async function markSeen(body, db) {
  const { group, question } = body;
  if (!GROUP.test(group ?? '') || !KNOWN.has(question)) return bad('invalid play');
  await db
    .prepare('INSERT INTO plays (group_code, question_id, played_at) VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET played_at = excluded.played_at')
    .bind(group, question, Date.now())
    .run();
  return json({ ok: true });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const route = `${request.method} ${url.pathname}`;
    try {
      if (route === 'GET /api/categories') return await categories(url, env.DB);
      if (route === 'POST /api/games' || route === 'POST /api/seen') {
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== 'object') return bad('invalid body');
        return await (url.pathname === '/api/games' ? newGame(body, env.DB) : markSeen(body, env.DB));
      }
      return json({ error: 'not found' }, 404);
    } catch (error) {
      console.error(error);
      return json({ error: 'server error' }, 500);
    }
  },
};
