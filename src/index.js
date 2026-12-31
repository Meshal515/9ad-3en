import { CATEGORIES, LEVELS, PICK } from '../public/categories.js';
import { QUESTIONS } from './questions.js';
import { generate, neediest } from './generate.js';

const IDS = new Set(CATEGORIES.map((c) => c.id));
const GROUP = /^[A-HJ-NP-Z2-9]{6}$/;
const json = (data, status = 200) =>
  Response.json(data, { status, headers: { 'cache-control': 'no-store' } });
const bad = (error) => json({ error }, 400);
// Questions grouped once per bank, so a large bank stays quick to search.
const key = (category, level) => `${category} ${level}`;
function index(questions) {
  const groups = new Map();
  for (const q of questions) {
    const k = key(q.category, q.level);
    if (groups.has(k)) groups.get(k).push(q);
    else groups.set(k, [q]);
  }
  return groups;
}
const BANK = index(QUESTIONS);
const KNOWN = new Set(QUESTIONS.map((q) => q.id));
const pool = (extra, category, level) => [...(BANK.get(key(category, level)) ?? []), ...(extra.get(key(category, level)) ?? [])];

// The written bank plus everything the AI added, and what this group has opened.
async function load(group, db) {
  const [ai, plays] = await db.batch([
    db.prepare("SELECT id, category, level, question, answer, image FROM ai_questions WHERE status = 'active'"),
    db.prepare('SELECT question_id, played_at FROM plays WHERE group_code = ?').bind(group),
  ]);
  return { extra: index(ai.results.map((q) => ({ ...q, image: q.image && JSON.parse(q.image) }))), seen: new Map(plays.results.map((r) => [r.question_id, r.played_at])) };
}

// How many full games each category still has without a repeat.
async function categories(url, db) {
  const group = url.searchParams.get('group') ?? '';
  if (!GROUP.test(group)) return bad('invalid group');
  const { extra, seen } = await load(group, db);
  const games = (c) => Math.min(...LEVELS.map((l) => Math.floor(pool(extra, c, l).filter((q) => !seen.has(q.id)).length / 2)));
  const ready = (c) => LEVELS.every((l) => pool(extra, c, l).length >= 2);
  return json({ categories: CATEGORIES.map(({ id }) => ({ id, games: games(id), ready: ready(id) })) });
}

// Two questions per level per category. Unopened ones come first; once a
// category runs out, the ones opened longest ago come back.
async function newGame(body, db) {
  const { group, categories: picked } = body;
  if (!GROUP.test(group ?? '')) return bad('invalid group');
  if (!Array.isArray(picked) || picked.length !== PICK || new Set(picked).size !== PICK || !picked.every((c) => IDS.has(c)))
    return bad('invalid categories');
  const { extra, seen } = await load(group, db);
  const draw = (c, l) =>
    pool(extra, c, l)
      .map((q) => ({ q, at: seen.get(q.id) ?? 0, r: Math.random() }))
      .sort((a, b) => a.at - b.at || a.r - b.r)
      .slice(0, 2)
      .map(({ q }) => q);
  const questions = picked.flatMap((c) => LEVELS.flatMap((l) => draw(c, l)));
  if (questions.length !== PICK * LEVELS.length * 2) return json({ error: 'not enough questions' }, 409);
  return json({ questions });
}

async function markSeen(body, db) {
  const { group, question } = body;
  if (!GROUP.test(group ?? '') || typeof question !== 'string') return bad('invalid play');
  await db
    .prepare(
      `INSERT INTO plays (group_code, question_id, played_at)
       SELECT ?1, ?2, ?3 WHERE ?4 OR EXISTS (SELECT 1 FROM ai_questions WHERE id = ?2)
       ON CONFLICT DO UPDATE SET played_at = excluded.played_at`,
    )
    .bind(group, question, Date.now(), KNOWN.has(question) ? 1 : 0)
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

  // Hourly: grow one category. Nothing a visitor does can trigger a paid call.
  async scheduled(event, env) {
    if (!env.OPENAI_API_KEY) return console.log('OPENAI_API_KEY is not set, skipping');
    const { micros } = await env.DB.prepare('SELECT micros FROM ai_spend WHERE id = 1').first();
    if (micros >= Number(env.AI_BUDGET_USD) * 1e6) return console.log('AI budget is used up');
    const category = await neediest(env.DB);
    if (!category) return console.log('every category is full');
    const run = { DB: env.DB, OPENAI_API_KEY: env.OPENAI_API_KEY, OPENAI_MODEL: env.OPENAI_MODEL, spent: 0 };
    try {
      const { rows, ...summary } = await generate(run, category);
      console.log(JSON.stringify(summary));
    } finally {
      await env.DB.prepare('UPDATE ai_spend SET micros = micros + ? WHERE id = 1').bind(Math.ceil(run.spent)).run();
    }
  },
};
