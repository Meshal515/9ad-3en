import { CATEGORIES, LEVELS, PICK } from '../public/categories.js';
import { REASONS } from '../public/reasons.js';
import { QUESTIONS } from './questions.js';
import { TWINS } from './twins.js';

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
const BY_ID = new Map(QUESTIONS.map((q) => [q.id, q]));
export const KNOWN = { has: (id) => BY_ID.has(id) };
// Questions that ask for the same fact count as one: opening one opens both.
const twins = new Map();
for (const pair of TWINS) {
  const [a, b] = pair.split(' ');
  twins.set(a, [...(twins.get(a) ?? []), b]);
  twins.set(b, [...(twins.get(b) ?? []), a]);
}
export const pool = (extra, category, level) => [...(BANK.get(key(category, level)) ?? []), ...(extra.get(key(category, level)) ?? [])];

// The written bank plus everything the AI added, and what this group has opened.
export async function load(group, db) {
  const [ai, plays] = await db.batch([
    db.prepare("SELECT id, category, level, question, answer, image FROM ai_questions WHERE status = 'active'"),
    db.prepare('SELECT question_id, played_at FROM plays WHERE group_code = ?').bind(group),
  ]);
  const seen = new Map(plays.results.map((r) => [r.question_id, r.played_at]));
  for (const { question_id, played_at } of plays.results)
    for (const id of twins.get(question_id) ?? []) seen.set(id, Math.max(seen.get(id) ?? 0, played_at));
  return { extra: index(ai.results.map((q) => ({ ...q, image: q.image && JSON.parse(q.image) }))), seen };
}

export const validPicks = (picked) => Array.isArray(picked) && picked.length === PICK && new Set(picked).size === PICK && picked.every((c) => IDS.has(c));

// Two questions per level per category. Unopened ones come first; once a
// category runs out, the ones opened longest ago come back.
export async function drawGame(group, picked, db) {
  const { extra, seen } = await load(group, db);
  const taken = new Set(), pictures = new Set();
  const draw = (c, l) => {
    const order = pool(extra, c, l)
      .map((q) => ({ q, at: seen.get(q.id) ?? 0, r: Math.random() }))
      .sort((a, b) => a.at - b.at || a.r - b.r)
      .map(({ q }) => q);
    const chosen = [];
    // A twin of a question already in this game is used only if nothing else is left.
    // Two questions with one picture share a game only when there is no other choice.
    for (const [spare, same] of [[false, false], [false, true], [true, true]])
      for (const q of order) {
        if (chosen.length === 2) break;
        if (chosen.includes(q) || (!spare && taken.has(q.id)) || (!same && pictures.has(q.image?.url))) continue;
        chosen.push(q);
        if (q.image) pictures.add(q.image.url);
        for (const id of twins.get(q.id) ?? []) taken.add(id);
      }
    return chosen;
  };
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

/* One-screen games: the device gets each question when it opens, and the answer when it is shown. */
const KEEP = 60 * 24 * 60 * 60 * 1000;
export async function saveGame(group, questions, db) {
  const id = crypto.randomUUID(), now = Date.now();
  await db.batch([
    db.prepare('INSERT INTO games (id, group_code, questions, created_at) VALUES (?, ?, ?, ?)').bind(id, group, questions.map((q) => q.id).join(' '), now),
    db.prepare('DELETE FROM games WHERE created_at < ?').bind(now - KEEP),
  ]);
  return id;
}
// The group playing this game, if the question is part of it.
export async function playing(game, question, db) {
  if (typeof game !== 'string' || typeof question !== 'string') return null;
  const row = await db.prepare('SELECT group_code, questions, created_at FROM games WHERE id = ?').bind(game).first();
  return row?.questions.split(' ').includes(question) ? row : null;
}
export const opened = async ({ group_code, created_at }, question, db) =>
  Boolean(await db.prepare('SELECT 1 FROM plays WHERE group_code = ? AND question_id = ? AND played_at >= ?').bind(group_code, question, created_at).first());
export async function find(id, db) {
  if (BY_ID.has(id)) return BY_ID.get(id);
  const q = await db.prepare('SELECT id, category, level, question, answer, image FROM ai_questions WHERE id = ?').bind(id).first();
  return q && { ...q, image: q.image && JSON.parse(q.image) };
}
export async function report(group, question, reason, db) {
  if (!Object.hasOwn(REASONS, reason)) return false;
  await db.prepare('INSERT INTO reports (question_id, group_code, reason, created_at) VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET reason = excluded.reason, created_at = excluded.created_at')
    .bind(question, group, reason, Date.now()).run();
  return true;
}
