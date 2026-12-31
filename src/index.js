import { CATEGORIES, LEVELS, PICK } from '../public/categories.js';

const IDS = new Set(CATEGORIES.map((c) => c.id));
const GROUP = /^[A-HJ-NP-Z2-9]{6}$/;
const json = (data, status = 200) =>
  Response.json(data, { status, headers: { 'cache-control': 'no-store' } });
const bad = (error) => json({ error }, 400);

// How many questions each category still has that this group has not opened.
async function categories(url, db) {
  const group = url.searchParams.get('group') ?? '';
  if (!GROUP.test(group)) return bad('invalid group');
  const { results } = await db
    .prepare(
      `SELECT q.category AS id, COUNT(*) AS total, SUM(p.question_id IS NULL) AS fresh
       FROM questions q LEFT JOIN plays p ON p.question_id = q.id AND p.group_code = ?
       GROUP BY q.category`,
    )
    .bind(group)
    .all();
  return json({ categories: results });
}

// Two questions per level per category. Unopened ones come first; once a
// category runs out, the ones opened longest ago come back.
async function newGame(body, db) {
  const { group, categories: picked } = body;
  if (!GROUP.test(group ?? '')) return bad('invalid group');
  if (!Array.isArray(picked) || new Set(picked).size !== PICK || picked.length !== PICK || !picked.every((c) => IDS.has(c)))
    return bad('invalid categories');

  const stmt = db.prepare(
    `SELECT q.id, q.category, q.level, q.question, q.answer
     FROM questions q LEFT JOIN plays p ON p.question_id = q.id AND p.group_code = ?
     WHERE q.category = ? AND q.level = ?
     ORDER BY p.played_at IS NOT NULL, p.played_at, RANDOM() LIMIT 2`,
  );
  const rows = await db.batch(picked.flatMap((c) => LEVELS.map((l) => stmt.bind(group, c, l))));
  const questions = rows.flatMap((r) => r.results);
  if (questions.length !== PICK * LEVELS.length * 2) return json({ error: 'not enough questions' }, 409);
  return json({ questions });
}

async function markSeen(body, db) {
  const { group, question } = body;
  if (!GROUP.test(group ?? '') || typeof question !== 'string') return bad('invalid play');
  await db
    .prepare(
      `INSERT INTO plays (group_code, question_id, played_at)
       SELECT ?, id, ? FROM questions WHERE id = ?
       ON CONFLICT DO UPDATE SET played_at = excluded.played_at`,
    )
    .bind(group, Date.now(), question)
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
