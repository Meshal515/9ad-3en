import { CATEGORIES, LEVELS, PICK } from '../public/categories.js';
import { QUESTIONS } from './questions.js';

const IDS = new Set(CATEGORIES.map((c) => c.id));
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
export const KNOWN = new Set(QUESTIONS.map((q) => q.id));
export const pool = (extra, category, level) => [...(BANK.get(key(category, level)) ?? []), ...(extra.get(key(category, level)) ?? [])];

// The written bank plus everything the AI added, and what this group has opened.
export async function load(group, db) {
  const [ai, plays] = await db.batch([
    db.prepare("SELECT id, category, level, question, answer, image FROM ai_questions WHERE status = 'active'"),
    db.prepare('SELECT question_id, played_at FROM plays WHERE group_code = ?').bind(group),
  ]);
  return { extra: index(ai.results.map((q) => ({ ...q, image: q.image && JSON.parse(q.image) }))), seen: new Map(plays.results.map((r) => [r.question_id, r.played_at])) };
}

export const validPicks = (picked) => Array.isArray(picked) && picked.length === PICK && new Set(picked).size === PICK && picked.every((c) => IDS.has(c));

// Two questions per level per category. Unopened ones come first; once a
// category runs out, the ones opened longest ago come back.
export async function drawGame(group, picked, db) {
  const { extra, seen } = await load(group, db);
  const draw = (c, l) =>
    pool(extra, c, l)
      .map((q) => ({ q, at: seen.get(q.id) ?? 0, r: Math.random() }))
      .sort((a, b) => a.at - b.at || a.r - b.r)
      .slice(0, 2)
      .map(({ q }) => q);
  const questions = picked.flatMap((c) => LEVELS.flatMap((l) => draw(c, l)));
  return questions.length === PICK * LEVELS.length * 2 ? questions : null;
}

// Categories with enough questions for a full game.
export async function stocked(group, db) {
  const { extra } = await load(group, db);
  return CATEGORIES.map((c) => c.id).filter((c) => LEVELS.every((l) => pool(extra, c, l).length >= 2));
}

export const remember = (group, question, db) =>
  db
    .prepare(
      `INSERT INTO plays (group_code, question_id, played_at)
       SELECT ?1, ?2, ?3 WHERE ?4 OR EXISTS (SELECT 1 FROM ai_questions WHERE id = ?2)
       ON CONFLICT DO UPDATE SET played_at = excluded.played_at`,
    )
    .bind(group, question, Date.now(), KNOWN.has(question) ? 1 : 0)
    .run();
