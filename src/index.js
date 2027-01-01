import { CATEGORIES, LEVELS } from '../public/categories.js';
import { drawGame, load, pool, remember, validPicks } from './bank.js';
import { generate, neediest } from './generate.js';

export { Room } from './room.js';
const GROUP = /^[A-HJ-NP-Z2-9]{6}$/;
const json = (data, status = 200) =>
  Response.json(data, { status, headers: { 'cache-control': 'no-store' } });
const bad = (error) => json({ error }, 400);
// How many full games each category still has without a repeat.
async function categories(url, db) {
  const group = url.searchParams.get('group') ?? '';
  if (!GROUP.test(group)) return bad('invalid group');
  const { extra, seen } = await load(group, db);
  const games = (c) => Math.min(...LEVELS.map((l) => Math.floor(pool(extra, c, l).filter((q) => !seen.has(q.id)).length / 2)));
  const ready = (c) => LEVELS.every((l) => pool(extra, c, l).length >= 2);
  return json({ categories: CATEGORIES.map(({ id }) => ({ id, games: games(id), ready: ready(id) })) });
}

async function newGame({ group, categories: picked }, db) {
  if (!GROUP.test(group ?? '')) return bad('invalid group');
  if (!validPicks(picked)) return bad('invalid categories');
  const questions = await drawGame(group, picked, db);
  return questions ? json({ questions }) : json({ error: 'not enough questions' }, 409);
}

async function markSeen({ group, question }, db) {
  if (!GROUP.test(group ?? '') || typeof question !== 'string') return bad('invalid play');
  await remember(group, question, db);
  return json({ ok: true });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const route = `${request.method} ${url.pathname}`;
    try {
      // One Durable Object per room code keeps everyone in it in step.
      const room = url.pathname.match(/^\/api\/rooms\/([A-HJ-NP-Z2-9]{5})$/)?.[1];
      if (room && env.ROOMS && request.headers.get('upgrade') === 'websocket') return await env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(request);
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
