import { CATEGORIES, LEVELS, PICK, SECTIONS } from './categories.js';
import { UI, LETTERS } from './icons.js';
import { PHOTOS } from './photos.js';

const app = document.getElementById('app');
const dialog = document.getElementById('dialog');
const CALL = 60; // seconds for calling a friend
const TIMES = [60, 30]; // the team whose turn it is, then the other team
const TEAM = ['saad', 'ain'];
const DEFAULT_NAMES = ['فريق صاد', 'فريق عين'];
const KEY = 'sad-ain';
const CODE = /^[A-HJ-NP-Z2-9]{6}$/;
const catalog = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const glyph = (t) => (t ? LETTERS[1].replace('glyph', 'glyph ain-glyph') : LETTERS[0]);

const newCode = () => {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return [...crypto.getRandomValues(new Uint8Array(6))].map((n) => abc[n % 32]).join('');
};
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
const state = { group: newCode(), names: [...DEFAULT_NAMES], screen: 'home', picks: [], game: null, ...load() };
// A pick saved before the categories changed may no longer exist.
state.picks = state.picks.filter((p) => catalog[p.id]);
if (state.game?.categories.some((id) => !catalog[id])) Object.assign(state, { game: null, screen: 'home' });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: play on without saving */ } };

async function api(path, body) {
  const res = await fetch(path, body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

/* ---------- screens ---------- */
// Each team gets each help once. `when` is where it can be used.
const AIDS = {
  pit: { name: 'الحفرة', when: 'board', hint: 'استخدموها قبل اختيار السؤال: إذا جاوبتوا صح، تنخصم نقاطه من الفريق الثاني.' },
  two: { name: 'جاوب جوابين', when: 'question', hint: 'لكم جوابين، ويكفي واحد صح.' },
  call: { name: 'اتصال بصديق', when: 'question', hint: 'دقيقة كاملة تكلمون فيها أي أحد.' },
};
const used = (t, aid) => state.game.log.some((l) => l.aids?.some((a) => a[0] === t && a[1] === aid)) || state.game.live?.some((a) => a[0] === t && a[1] === aid);
const aidButton = (t, aid) => {
  const active = state.game.live?.some((a) => a[0] === t && a[1] === aid);
  return `<button class="aid" data-aid="${aid}" aria-pressed="${Boolean(active)}" title="${AIDS[aid].hint}" ${used(t, aid) && !active ? 'disabled' : ''}>${UI[aid]}<span>${AIDS[aid].name}</span></button>`;
};
const half = (t, inner) => `<section class="half ${TEAM[t]}" data-half="${t}">${glyph(t)}${inner}</section>`;

const screens = {
  home: () => `<div class="screen"><h1 class="sr" tabindex="-1">صاد عين، لعبة أسئلة لفريقين</h1><div class="halves">
    ${[0, 1].map((t) => half(t, `<label class="naming"><span>${UI.pen}اسم الفريق ${t ? 'الثاني' : 'الأول'}</span><input class="name" data-name="${t}" maxlength="18" autocomplete="off" enterkeyhint="done" placeholder="${DEFAULT_NAMES[t]}" value="${esc(state.names[t])}"></label>`)).join('')}
    <div class="dock"><button class="btn" data-do="pick">اختاروا الفئات</button>
    <button class="code" data-do="code">رمز الجمعة <b dir="ltr">${state.group}</b></button></div>
    <button class="round gear" data-do="settings" aria-label="الضبط">${UI.gear}</button></div></div>`,

  pick: () => `<div class="screen"><header class="head"><div><h1 tabindex="-1">اختاروا 6 فئات</h1><p class="turn" id="turn" aria-live="polite"></p></div>
    <button class="round" data-do="home" aria-label="رجوع للبداية">${UI.close}</button></header>
    <div id="notice"></div>
    <nav class="chips" aria-label="الأقسام">${SECTIONS.map((x) => `<a href="#s-${x.id}">${x.name}</a>`).join('')}</nav>
    <div class="sections">${SECTIONS.map((x) => `<details class="section" id="s-${x.id}" open><summary><h2>${x.name}</h2>${UI.minus}</summary><div class="cats">${x.categories.map(card).join('')}</div></details>`).join('')}</div>
    <footer class="bar">${[0, 1].map((t) => `<div class="tray ${TEAM[t]}" data-tray="${t}"></div>`).join('')}<button class="btn main" data-do="start" id="start"></button></footer></div>`,

  board: () => {
    const g = state.game;
    return `<div class="screen"><h1 class="sr" tabindex="-1">لوحة الأسئلة، الدور على ${esc(state.names[g.turn])}</h1>
    <header class="scores">${[0, 1].map((t) => `<div class="score ${TEAM[t]} ${g.turn === t ? 'on' : ''}">${LETTERS[t]}<div><span>${esc(state.names[t])}</span><b dir="ltr">${scores()[t]}</b></div><p class="left" aria-label="وسائل المساعدة الباقية">${Object.keys(AIDS).map((a) => `<i class="${used(t, a) ? 'gone' : ''}" title="${AIDS[a].name}">${UI[a]}</i>`).join('')}</p></div>`).join('')}</header>
    <div class="board">${g.categories.map((id) => `<section class="col"><h2><span class="art">${photo(id)}</span><span class="label" dir="auto">${catalog[id].name}</span></h2><div class="grid">${tiles(id)}</div></section>`).join('')}</div>
    <footer class="tools">${aidButton(g.turn, 'pit')}${g.log.length ? `<button class="btn icon" data-do="undo">${UI.undo}تراجع عن آخر سؤال</button>` : ''}<button class="btn" data-do="settings">الضبط</button><button class="btn" data-do="quit">إنهاء اللعبة</button></footer></div>`;
  },

  question: () => {
    const { open } = state.game, q = question(open.id), t = open.team;
    const figure = q.image ? `<figure class="shot"><img src="${esc(q.image.url)}" alt="صورة السؤال"></figure>` : '';
    const head = `<header class="qhead"><span class="art">${photo(q.category)}</span><p><span dir="auto">${catalog[q.category].name}</span><small>${open.revealed ? 'الإجابة' : `الجواب عند ${esc(state.names[t])}`}</small></p><b class="worth l${q.level}">${q.level}</b>`;
    if (open.revealed)
      return `<div class="screen">${head}</header><div class="qbody open ${figure && 'with-shot'}">${figure}<div class="text"><h1 tabindex="-1">${esc(q.question)}</h1><p class="answer" dir="auto">${esc(q.answer)}</p></div></div>
      <footer class="who"><p>مين جاوب صح؟</p><div class="acts">${[0, 1].map((i) => `<button class="btn team ${TEAM[i]}" data-win="${i}">${esc(state.names[i])}</button>`).join('')}<button class="btn" data-win="-1">محد</button></div></footer></div>`;
    return `<div class="screen ${TEAM[t]}"><div class="meter"><i id="meter"></i></div>${head}<div class="clock" id="clock" role="timer" aria-label="الثواني المتبقية"></div></header>
      <div class="qbody ${figure && 'with-shot'}">${figure}<div class="text"><h1 tabindex="-1">${esc(q.question)}</h1><div class="aids">${state.game.live?.some((a) => a[1] === 'pit') ? `<span class="aid note">${UI.pit}<span>الحفرة مفعّلة</span></span>` : ''}${aidButton(t, 'two')}${aidButton(t, 'call')}</div></div></div>
      <footer class="acts qacts"><button class="btn icon" data-do="pause">${open.paused ? `${UI.play}كمّل الوقت` : `${UI.pause}وقّف الوقت`}</button>
      ${open.phase === 0 ? `<button class="btn" data-do="pass">حوّل إلى ${esc(state.names[1 - t])}</button>` : ''}<button class="btn main" data-do="reveal">أظهر الإجابة</button></footer></div>`;
  },

  result: () => {
    const s = scores(), tie = s[0] === s[1];
    return `<div class="screen"><h1 class="sr" tabindex="-1">${tie ? 'تعادل' : `الفائز ${esc(state.names[s[0] > s[1] ? 0 : 1])}`}</h1><div class="halves">
    ${[0, 1].map((t) => half(t, `<p class="result">${esc(state.names[t])}<b>${s[t]}</b>${tie ? 'تعادل' : s[t] > s[1 - t] ? 'مبروك الفوز' : 'حظ أوفر'}</p>`)).join('')}
    <div class="dock"><button class="btn" data-do="again">لعبة جديدة</button></div></div></div>`;
  },
};

const photo = (id) => `<img src="${esc(PHOTOS[id].url)}" alt="" loading="lazy" decoding="async" style="object-position:${PHOTOS[id].focus ?? '50% 50%'}">`;
const card = (c) => `<button class="cat" data-cat="${c.id}"><span class="art">${photo(c.id)}</span><small data-left="${c.id}" hidden></small><i class="stamp"></i><strong dir="auto">${c.name}</strong></button>`;
const question = (id) => state.game.questions.find((q) => q.id === id);
const scores = () => state.game.log.reduce((s, l) => {
  if (l.win < 0) return s;
  const points = question(l.id).level;
  s[l.win] += points;
  if (l.aids?.some((a) => a[0] === l.win && a[1] === 'pit')) s[1 - l.win] -= points;
  return s;
}, [0, 0]);
function tiles(cat) {
  return LEVELS.flatMap((level) => state.game.questions.filter((q) => q.category === cat && q.level === level)).map((q) => {
    const done = state.game.log.find((l) => l.id === q.id);
    if (!done) return `<button class="tile l${q.level}" data-q="${esc(q.id)}" aria-label="${catalog[cat].name} ${q.level}">${q.level}</button>`;
    return done.win < 0 ? '<div class="tile done"><span class="sr">محد جاوب</span></div>'
      : `<div class="tile done won ${TEAM[done.win]}"><span class="sr">${esc(state.names[done.win])}</span>${LETTERS[done.win]}</div>`;
  }).join('');
}

function render(moveFocus = true) {
  save();
  app.innerHTML = screens[state.screen]();
  if (moveFocus) { app.querySelector('h1')?.focus({ preventScroll: true }); scrollTo(0, 0); }
  if (state.screen === 'pick') { syncPicks(); loadCounts(); }
  if (state.screen === 'result') {
    const s = scores();
    if (s[0] !== s[1]) requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = app.querySelector(`[data-half="${s[0] > s[1] ? 0 : 1}"]`);
      if (el) el.style.flexGrow = 2;
    }));
  }
  tick();
}
const go = (screen) => { state.screen = screen; render(); };

/* ---------- picking: teams alternate ---------- */
const nextPicker = () => (state.picks.filter((p) => p.team === 0).length <= state.picks.filter((p) => p.team === 1).length ? 0 : 1);
function syncPicks() {
  for (const el of app.querySelectorAll('.cat')) {
    const pick = state.picks.find((p) => p.id === el.dataset.cat);
    el.setAttribute('aria-pressed', Boolean(pick));
    el.classList.remove(...TEAM);
    if (pick) el.classList.add(TEAM[pick.team]);
    el.querySelector('.stamp').innerHTML = pick ? LETTERS[pick.team] : '';
  }
  for (const t of [0, 1]) {
    const mine = state.picks.filter((p) => p.team === t);
    app.querySelector(`[data-tray="${t}"]`).innerHTML = `<b>${esc(state.names[t])}</b>${[0, 1, 2].map((i) =>
      mine[i] ? `<button class="slot art" data-cat="${mine[i].id}" aria-label="شيل ${catalog[mine[i].id].name}">${photo(mine[i].id)}</button>` : '<span class="slot"></span>').join('')}`;
  }
  const left = PICK - state.picks.length, start = document.getElementById('start');
  start.disabled = left > 0;
  start.textContent = left === 0 ? 'ابدأ اللعبة' : left === 1 ? 'باقي فئة وحدة' : left === 2 ? 'باقي فئتين' : `باقي ${left} فئات`;
  document.getElementById('turn').textContent = left ? `الاختيار على ${state.names[nextPicker()]}` : 'جاهزين';
}
async function loadCounts() {
  try {
    const { categories } = await api(`/api/categories?group=${state.group}`);
    for (const c of categories) {
      const el = app.querySelector(`[data-left="${c.id}"]`), n = c.games;
      if (!el) continue;
      el.hidden = false;
      el.closest('.cat').disabled = !c.ready;
      el.classList.toggle('out', n === 0);
      el.textContent = !c.ready ? 'قريبًا' : n === 0 ? 'لعبتوها كلها' : n === 1 ? 'باقي لعبة' : n === 2 ? 'باقي لعبتين' : n <= 10 ? `باقي ${n} ألعاب` : `باقي ${n} لعبة`;
    }
  } catch { notice('ما قدرنا نوصل للأسئلة. تأكد من الإنترنت وحاول مرة ثانية.', 'retry'); }
}
function notice(text, action) {
  const el = document.getElementById('notice');
  if (el) el.innerHTML = `<div class="notice" role="alert">${text}<button class="btn" data-do="${action}">حاول مرة ثانية</button></div>`;
}
async function start(button) {
  button.disabled = true;
  button.textContent = 'نجهز الأسئلة';
  try {
    const categories = state.picks.map((p) => p.id);
    const { questions } = await api('/api/games', { group: state.group, categories });
    state.game = { categories, questions, turn: 0, log: [], open: null, live: [] };
    state.picks = [];
    // Fetch the pictures now, so each one is ready when its question opens.
    for (const q of questions) if (q.image) new Image().src = q.image.url;
    go('board');
  } catch {
    if (state.screen !== 'pick') return;
    syncPicks();
    notice('ما قدرنا نبدأ اللعبة. تأكد من الإنترنت وحاول مرة ثانية.', 'start-again');
  }
}

/* ---------- question clock ---------- */
let endsAt = 0, frame = 0;
function openQuestion(id) {
  state.game.open = { id, team: state.game.turn, phase: 0, left: TIMES[0] * 1000, paused: false, revealed: false };
  api('/api/seen', { group: state.group, question: id }).catch(() => {});
  setClock();
  go('question');
}
const setClock = () => { endsAt = performance.now() + state.game.open.left; };
function pass() {
  Object.assign(state.game.open, { team: 1 - state.game.open.team, phase: 1, left: TIMES[1] * 1000, span: undefined, paused: false });
  setClock();
  render();
}
function tick() {
  cancelAnimationFrame(frame);
  const open = state.game?.open;
  if (state.screen !== 'question' || !open || open.revealed) return;
  const before = Math.ceil(open.left / 1000);
  if (!open.paused) open.left = Math.max(0, endsAt - performance.now());
  const seconds = Math.ceil(open.left / 1000);
  document.getElementById('clock').textContent = seconds;
  document.getElementById('meter').style.transform = `scaleX(${open.left / (open.span ?? TIMES[open.phase] * 1000)})`;
  if (seconds !== before) save();
  if (open.left === 0) { if (open.phase === 0) pass(); return; }
  if (!open.paused) frame = requestAnimationFrame(tick);
}
function award(win) {
  const g = state.game;
  g.log.push({ id: g.open.id, win, turn: g.turn, aids: g.live ?? [] });
  g.live = [];
  g.open = null;
  g.turn = 1 - g.turn;
  go(g.log.length === g.questions.length ? 'result' : 'board');
}

// Pressing a help again before it matters takes it back; a call has already started its minute.
function useAid(aid) {
  const g = state.game, t = AIDS[aid].when === 'board' ? g.turn : g.open.team;
  g.live ??= [];
  const i = g.live.findIndex((a) => a[0] === t && a[1] === aid);
  if (i >= 0) {
    if (aid === 'call') return;
    g.live.splice(i, 1);
  } else {
    g.live.push([t, aid]);
    if (aid === 'call') {
      Object.assign(g.open, { left: CALL * 1000, span: CALL * 1000, paused: false });
      setClock();
    }
  }
  render(false);
  app.querySelector(`[data-aid=${aid}]`)?.focus();
}

/* ---------- dialogs ---------- */
function ask(html) { dialog.innerHTML = html; if (!dialog.open) dialog.showModal(); }
const askCode = () => ask(`<form data-form="code"><h2>رمز الجمعة</h2><p>الرمز يحفظ الأسئلة اللي لعبتوها عشان ما تتكرر. اكتبه في أي جهاز ثاني وكملوا عليه.</p>
  <label>الرمز<input name="code" dir="ltr" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${state.group}"></label><p class="err" role="alert"></p>
  <div class="acts"><button class="btn main">احفظ الرمز</button><button type="button" class="btn" data-do="dismiss">رجوع</button></div></form>`);
const askQuit = () => ask(`<h2>تنهون اللعبة؟</h2><p>بتطلع النتيجة الحالية، وما تقدرون ترجعون لهاللوحة.</p>
  <div class="acts"><button class="btn main" data-do="finish">إنهاء اللعبة</button><button class="btn" data-do="dismiss">كملوا اللعب</button></div>`);

const PALETTES = [['classic', 'كلاسيك'], ['oasis', 'واحة'], ['sunset', 'غروب'], ['sea', 'بحر'], ['coffee', 'قهوة']];
const right = (name, p) => `<li><a href="${esc(p.page)}" target="_blank" rel="noopener">${esc(name)}</a><span dir="ltr">${esc(p.credit)}</span></li>`;
function showSettings() {
  const asked = (state.game?.questions ?? []).filter((q) => q.image && state.game.log.some((l) => l.id === q.id));
  const look = window.look.get();
  const pick = (kind, value, label) => `<button data-look="${kind}" data-value="${value}" aria-pressed="${look[kind] === value}">${label}</button>`;
  ask(`<h2>الضبط</h2>
  <h3>المظهر</h3><div class="choices">${pick('mode', 'auto', 'تلقائي')}${pick('mode', 'light', 'فاتح')}${pick('mode', 'dark', 'داكن')}</div>
  <h3>الألوان</h3><div class="palettes">${PALETTES.map(([id, name]) => pick('palette', id, `<i data-swatch="${id}"></i>${name}`)).join('')}</div>
  <div class="setting"><span>رمز الجمعة <b dir="ltr">${state.group}</b></span>${state.screen === 'home' ? '<button class="btn" data-do="code">غيّر الرمز</button>' : ''}</div>
  <details class="rights"><summary>الحقوق${UI.minus}</summary><p>الصور ملك لأصحابها، وجهازك يحمّلها من مصدرها مباشرة. اضغط الاسم عشان تشوف المصدر والرخصة.</p>
  <ul class="credits">${asked.map((q) => right(q.question, q.image)).join('')}${CATEGORIES.map((c) => right(c.name, PHOTOS[c.id])).join('')}</ul></details>
  <button class="btn main wide" data-do="dismiss">تم</button>`);
}

/* ---------- actions ---------- */
const actions = {
  home: () => go('home'),
  pick: () => go('pick'),
  retry: () => { document.getElementById('notice').innerHTML = ''; loadCounts(); },
  'start-again': () => { document.getElementById('notice').innerHTML = ''; start(document.getElementById('start')); },
  start,
  code: askCode,
  settings: showSettings,
  dismiss: () => dialog.close(),
  quit: askQuit,
  finish: () => { dialog.close(); go('result'); },
  again: () => { state.game = null; go('pick'); },
  undo: () => { state.game.turn = state.game.log.pop().turn; state.game.live = []; render(); },
  pass,
  pause: () => {
    const { open } = state.game;
    open.paused = !open.paused;
    if (!open.paused) setClock();
    render(false);
    app.querySelector('[data-do=pause]').focus();
  },
  reveal: () => { state.game.open.revealed = true; render(); },
};
document.addEventListener('click', (e) => {
  const el = e.target.closest('button');
  if (!el || el.disabled) return;
  const { do: action, cat, q, win, look: kind, value, aid } = el.dataset;
  if (aid) return useAid(aid);
  if (kind) {
    window.look.set({ [kind]: value });
    for (const b of dialog.querySelectorAll(`[data-look=${kind}]`)) b.setAttribute('aria-pressed', b === el);
  } else if (action) actions[action](el);
  else if (q) openQuestion(q);
  else if (win) award(Number(win));
  else if (cat) {
    const i = state.picks.findIndex((p) => p.id === cat);
    if (i >= 0) state.picks.splice(i, 1);
    else if (state.picks.length < PICK) state.picks.push({ id: cat, team: nextPicker() });
    save();
    syncPicks();
  }
});
app.addEventListener('focusin', (e) => { if (e.target.dataset.name !== undefined) e.target.select(); });
app.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset.name !== undefined) e.target.blur(); });
app.addEventListener('input', (e) => {
  const t = e.target.dataset.name;
  if (t === undefined) return;
  state.names[t] = e.target.value.trim() || DEFAULT_NAMES[t];
  save();
});
dialog.addEventListener('submit', (e) => {
  e.preventDefault();
  const code = new FormData(e.target).get('code').trim().toUpperCase();
  if (!CODE.test(code)) { dialog.querySelector('.err').textContent = 'الرمز 6 خانات، حروف إنجليزية وأرقام، بدون O وI و0 و1.'; return; }
  state.group = code;
  dialog.close();
  render();
});

// Pictures come from other sites, so give a slow one three more chances.
// Until it arrives it shows as a plain panel, never a broken icon.
app.addEventListener('error', ({ target: img }) => {
  if (img.tagName !== 'IMG') return;
  img.parentElement.classList.add('missing');
  const tries = Number(img.dataset.tries ?? 0);
  if (tries === 3) return;
  img.dataset.tries = tries + 1;
  setTimeout(() => { img.src = img.src; }, 1500 * (tries + 1));
}, true);
app.addEventListener('load', ({ target }) => { if (target.tagName === 'IMG') target.parentElement.classList.remove('missing'); }, true);

if (state.game?.open) setClock();
render();
