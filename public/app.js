import { CATEGORIES, LEVELS, PICK, SECTIONS } from './categories.js';
import { AIDS, FINAL, HELPS, land, respun, spins, times, unused, WHEEL } from './aids.js';
import { LOGO, MARKS, UI } from './icons.js';
import { REASONS } from './reasons.js';
import { PHOTOS } from './photos.js';
import { ONLINE } from './edition.js';
import { join, player, ROOM } from './online.js';

const app = document.getElementById('app');
const dialog = document.getElementById('dialog');
const CALL = 60; // seconds for calling a friend
const TIMES = [60, 30]; // the team whose turn it is, then the other team
const TEAM = ['saad', 'ain'];
const DEFAULT_NAMES = ['الفريق الأول', 'الفريق الثاني'];
const SHOWN = ['football', 'anime', 'cars', 'stranger', 'potter', 'food', 'landmarks', 'gta']; // categories pictured on the home page
const KEY = 'sad-ain';
const CODE = /^[A-HJ-NP-Z2-9]{6}$/;
const catalog = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const newCode = () => {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return [...crypto.getRandomValues(new Uint8Array(6))].map((n) => abc[n % 32]).join('');
};
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
let state = { group: newCode(), names: [...DEFAULT_NAMES], screen: 'home', picks: [], helps: [[], []], game: null, ...load() };
// A pick saved before the categories changed may no longer exist.
state.picks = state.picks.filter((p) => catalog[p.id]);
if (state.game?.categories.some((id) => !catalog[id])) Object.assign(state, { game: null, screen: 'home' });
// While online, `net` holds the connection and `state` mirrors the referee's view.
let net = null, view = null, offline = null;
const save = () => { if (net) return; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: play on without saving */ } };

async function api(path, body) {
  const res = await fetch(path, body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

/* ---------- screens ---------- */
// Each team chooses three helps and uses each once. Games saved before that had these four.
const helps = (t) => state.game.helps?.[t] ?? ['pit', 'block', 'two', 'call'];
const aidButtons = (t, when) => (mayHelp(t) ? helps(t).filter((a) => AIDS[a].when === when).map((a) => aidButton(t, a)).join('') : '');
// Six helps to choose from, with the team's choice pressed in.
const chooser = (t, chosen, may = true) => `<div class="choose" role="group" aria-label="وسائل المساعدة"><p>${chosen.length < HELPS ? `وسائل المساعدة، اختاروا ${HELPS}` : 'وسائل المساعدة جاهزة'}</p><div>${Object.entries(AIDS).map(([id, x]) =>
  `<button class="help" data-help="${id}" data-team="${t}" aria-pressed="${chosen.includes(id)}" title="${x.hint}" ${may && (chosen.includes(id) || chosen.length < HELPS) ? '' : 'disabled'}>${UI[id]}<span>${x.name}</span></button>`).join('')}</div></div>`;
const used = (t, aid) => state.game.log.some((l) => l.aids?.some((a) => a[0] === t && a[1] === aid)) || state.game.live?.some((a) => a[0] === t && a[1] === aid);
const aidButton = (t, aid) => {
  const active = state.game.live?.some((a) => a[0] === t && a[1] === aid);
  return `<button class="aid" data-aid="${aid}" aria-pressed="${Boolean(active)}" title="${AIDS[aid].hint}" ${used(t, aid) && (!active || FINAL.has(aid)) ? 'disabled' : ''}>${UI[aid]}<span>${AIDS[aid].name}</span></button>`;
};
// Helps taken before the question was opened stay visible to both teams while it is up.
const notes = () => (spins(state.game.live).some((a) => a[2] === 'triple') ? `<span class="aid note">${UI.roulette}<span>السؤال بثلاث أضعاف</span></span>` : '') + (state.game.live ?? []).filter((a) => AIDS[a[1]].when === 'board' && a[1] !== 'roulette').map(([t, aid]) =>
  `<span class="aid note">${UI[aid]}<span>${aid === 'pit' ? 'الحفرة مفعّلة' : aid === 'double' ? 'النقاط دبل' : `بلوك على لاعب من ${esc(state.names[1 - t])}`}</span></span>`).join('');
const half = (t, inner) => `<section class="half ${TEAM[t]}" data-half="${t}">${inner}</section>`;

const screens = {
  home: () => `<div class="screen landing"><header class="top"><button class="round" data-do="settings" aria-label="الضبط">${UI.gear}</button></header>
    <section class="hero"><div class="fan" aria-hidden="true">${SHOWN.map((id, i) => `<figure style="--i:${i}"><span class="art">${photo(id)}</span><figcaption dir="auto">${catalog[id].name}</figcaption></figure>`).join('')}</div>
      <div class="pitch"><h1 tabindex="-1">${LOGO}</h1><p>ست فئات، 36 سؤال، وفريق واحد يفوز.</p>
      <div class="acts"><button class="btn start" data-do="${ONLINE ? 'create' : 'setup'}">إنشاء لعبة</button>${state.game ? '<button class="btn ghost" data-do="resume">كمّل لعبتكم</button>' : ONLINE ? '<button class="btn ghost" data-do="online">عندي رمز غرفة</button>' : ''}</div></div></section>
    <section class="lifts"><h2>وسائل المساعدة</h2><p>ست وسائل، كل فريق يختار منها ثلاث ويستخدم كل وحدة مرة.</p><ul>${Object.entries(AIDS).map(([id, x]) => `<li>${UI[id]}<h3>${x.name}</h3><p>${x.hint}</p></li>`).join('')}</ul></section></div>`,

  create: () => `<div class="screen"><header class="head"><h1 tabindex="-1">كيف بتلعبون؟</h1><button class="round" data-do="home" aria-label="رجوع للبداية">${UI.close}</button></header>
    <div class="ways"><button class="way saad" data-do="setup">${UI.tv}<strong>على شاشة وحدة</strong><span>كلكم بنفس المكان، واللعبة على تلفزيون أو لابتوب أو جوال واحد.</span></button>
    <button class="way ain" data-do="online">${UI.phones}<strong>أونلاين</strong><span>كل واحد من جهازه. سوّوا غرفة وأرسلوا رابطها، وتكلموا بالديسكورد.</span></button></div></div>`,

  setup: () => `<div class="screen"><header class="head"><div><h1 tabindex="-1">سمّوا الفريقين</h1><p class="turn">وكل فريق يختار ثلاث وسائل مساعدة.</p></div><button class="round" data-do="${ONLINE ? 'create' : 'home'}" aria-label="رجوع">${UI.close}</button></header>
    <div class="teams setup">${[0, 1].map((t) => `<section class="side ${TEAM[t]}">${MARKS[t]}<label class="naming"><span>${UI.pen}اسم الفريق</span><input class="name" data-name="${t}" maxlength="18" autocomplete="off" enterkeyhint="done" placeholder="${DEFAULT_NAMES[t]}" value="${esc(state.names[t])}"></label>${chooser(t, state.helps[t])}</section>`).join('')}</div>
    <footer class="bar"><button class="btn" data-do="code">رمز الجمعة <b dir="ltr">${state.group}</b></button><button class="btn main" data-do="pick" ${state.helps.every((h) => h.length === HELPS) ? '' : 'disabled'}>اختاروا الفئات</button></footer></div>`,

  online: () => `<div class="screen"><header class="head"><div><h1 tabindex="-1">أونلاين</h1><p class="turn">نفس اللعبة، والكل يشوف نفس الشاشة. تكلموا بالديسكورد.</p></div><button class="round" data-do="home" aria-label="رجوع للبداية">${UI.close}</button></header>
    <form class="panel" data-form="room"><label>اسمك<input name="player" maxlength="16" autocomplete="nickname" required value="${esc(player.name)}"></label>
    <label>رمز الغرفة<input name="room" dir="ltr" class="room-code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(invited)}"></label>
    <p class="err" role="alert" id="room-error"></p>
    <button class="btn main" name="go" value="join">ادخل الغرفة</button><p class="or">أو</p><button class="btn" name="go" value="create">سوّ غرفة جديدة</button></form></div>`,

  lobby: () => `<div class="screen"><header class="head"><div><h1 tabindex="-1">غرفة <span dir="ltr" class="room-code">${net.code}</span></h1><p class="turn">أرسل الرابط للربع. اللي سوّى الغرفة هو الليدر، ومافي حد لعدد اللاعبين.</p></div><button class="btn icon" data-do="share">${UI.share}<span>أرسل الرابط</span></button></header>
    <div class="teams">${[0, 1].map((t) => {
      const mine = view.me.team === t, leads = view.me.leader;
      return `<section class="side ${TEAM[t]}">${MARKS[t]}${leads ? `<label class="naming"><span>${UI.pen}اسم الفريق</span><input class="name" data-team-name="${t}" data-key="team-${t}" maxlength="18" autocomplete="off" enterkeyhint="done" value="${esc(state.names[t])}"></label>` : `<h2>${esc(state.names[t])}</h2>`}
      <p>${view.players.filter((p) => p.team === t && p.online).length} متصلين</p><ul>${view.players.filter((p) => p.team === t).map((p) => `<li class="${p.online && !p.away ? '' : 'away'}">${p.leader ? UI.crown : ''}<span>${esc(p.name)}</span>${p.me ? '<small>أنت</small>' : p.online ? (p.away ? '<small>بعيد</small>' : '') : '<small>طلع</small>'}</li>`).join('')}</ul>
      ${chooser(t, view.helps[t], mine || leads)}
      ${mine ? '' : `<button class="btn" data-net="team" data-team="${t}">ادخل هالفريق</button>`}</section>`;
    }).join('')}</div><footer class="bar"><button class="btn" data-do="leave">اطلع من الغرفة</button>${view.me.leader ? `<button class="btn main" data-net="start" ${[0, 1].every((t) => view.players.some((p) => p.team === t) && view.helps[t].length === HELPS) ? '' : 'disabled'}>ابدأ</button>` : `<p class="whose">${esc(view.leader)} يبدأ اللعبة</p>`}</footer></div>`,

  pick: () => `<div class="screen"><header class="head"><div><h1 tabindex="-1">كل فريق يختار 3 فئات</h1><p class="turn" id="turn" aria-live="polite"></p>${badge()}</div>
    <button class="round" data-do="${net ? 'leave' : 'setup'}" aria-label="${net ? 'اطلع من الغرفة' : 'رجوع'}">${UI.close}</button></header>
    <div id="notice"></div>
    <nav class="chips" aria-label="الأقسام">${SECTIONS.map((x) => `<a href="#s-${x.id}">${x.name}</a>`).join('')}</nav>
    <div class="sections">${SECTIONS.map((x) => `<details class="section" id="s-${x.id}" open><summary><h2>${x.name}</h2>${UI.minus}</summary><div class="cats">${x.categories.map(card).join('')}</div></details>`).join('')}</div>
    <footer class="bar">${[0, 1].map((t) => `<div class="tray ${TEAM[t]}" data-tray="${t}"></div>`).join('')}${net ? '' : '<button class="btn main" data-do="start" id="start"></button>'}</footer></div>`,

  board: () => {
    const g = state.game;
    return `<div class="screen"><h1 class="sr" tabindex="-1">لوحة الأسئلة، الدور على ${esc(state.names[g.turn])}</h1>
    <header class="scores">${[0, 1].map((t) => `<div class="score ${TEAM[t]} ${g.turn === t ? 'on' : ''}">${MARKS[t]}<div><span>${esc(state.names[t])}</span><b dir="ltr">${scores()[t]}</b></div><p class="left" aria-label="وسائل المساعدة الباقية">${helps(t).map((a) => `<i class="${used(t, a) ? 'gone' : ''}" title="${AIDS[a].name}">${UI[a]}</i>`).join('')}</p></div>`).join('')}</header>
    <div class="board">${g.categories.map((id) => `<section class="col"><h2><span class="art">${photo(id)}</span><span class="label" dir="auto">${catalog[id].name}</span></h2><div class="grid">${tiles(id)}</div></section>`).join('')}</div>
    ${net ? `<div class="strip">${badge()}${led()}</div>` : ''}<footer class="tools">${aidButtons(g.turn, 'board')}${g.log.length && runs() ? `<button class="btn icon" data-do="undo">${UI.undo}تراجع عن آخر سؤال</button>` : ''}<button class="btn" data-do="settings">الضبط</button>${runs() ? '<button class="btn" data-do="quit">إنهاء اللعبة</button>' : ''}${net ? '<button class="btn" data-do="leave">اطلع من الغرفة</button>' : ''}</footer></div>`;
  },

  question: () => {
    const { open } = state.game, q = question(open.id), t = open.team;
    // The answer brings its own picture when it has one.
    const shot = (open.revealed && q.proof) || q.image;
    const figure = shot && !broken.has(shot.url) ? `<figure class="shot"><img src="${esc(shot.url)}" ${shot === q.image && !q.image.helper ? '' : 'data-helper'} alt="${shot === q.proof ? 'صورة الإجابة' : 'صورة السؤال'}"></figure>` : '';
    const head = `<header class="qhead"><span class="art">${photo(q.category)}</span><p><span dir="auto">${catalog[q.category].name}</span><small>${open.revealed ? 'الإجابة' : `الجواب عند ${esc(state.names[t])}`}</small></p><b class="worth l${q.level}">${q.level}</b>`;
    if (open.revealed)
      return `<div class="screen">${head}${net || state.game.id ? `<button class="btn flag" data-do="flag">${UI.flag}<span>بلّغ عن السؤال</span></button>` : ''}</header><div class="qbody open ${figure && 'with-shot'}">${figure}<div class="text"><h1 tabindex="-1">${wording(q)}</h1><p class="answer" dir="auto">${esc(q.answer)}</p></div></div>
      <footer class="who">${runs() ? '<p>مين جاوب صح؟</p>' : led('يحدد مين جاوب صح')}<div class="acts" ${runs() ? '' : 'hidden'}>${[0, 1].map((i) => `<button class="btn team ${TEAM[i]}" data-win="${i}">${esc(state.names[i])}</button>`).join('')}<button class="btn" data-win="-1">محد</button></div></footer></div>`;
    return `<div class="screen ${TEAM[t]}"><div class="meter"><i id="meter"></i></div>${head}<div class="clock" id="clock" role="timer" aria-label="الثواني المتبقية"></div>${runs() ? `<button class="round" data-do="unopen" aria-label="رجوع بدون جواب" title="رجوع بدون جواب">${UI.close}</button>` : ''}</header>
      <div class="qbody ${figure && 'with-shot'}">${figure}<div class="text"><h1 tabindex="-1">${wording(q)}</h1><div class="aids">${notes()}${aidButtons(t, 'question')}</div></div></div>
      <footer class="acts qacts">${runs() ? '' : led()}<div class="acts" ${runs() ? '' : 'hidden'}><button class="btn icon" data-do="pause">${open.paused ? `${UI.play}كمّل الوقت` : `${UI.pause}وقّف الوقت`}</button>
      ${open.phase === 0 ? `<button class="btn" data-do="pass">حوّل إلى ${esc(state.names[1 - t])}</button>` : ''}<button class="btn main" data-do="reveal">أظهر الإجابة</button></div></footer></div>`;
  },

  result: () => {
    const s = scores(), tie = s[0] === s[1];
    return `<div class="screen"><h1 class="sr" tabindex="-1">${tie ? 'تعادل' : `الفائز ${esc(state.names[s[0] > s[1] ? 0 : 1])}`}</h1><div class="halves">
    ${[0, 1].map((t) => half(t, `<p class="result">${esc(state.names[t])}<b>${s[t]}</b>${tie ? 'تعادل' : s[t] > s[1 - t] ? 'مبروك الفوز' : 'حظ أوفر'}</p>`)).join('')}
    <div class="dock">${net && !view.me.leader ? `<p class="code">${esc(view.leader)} يبدأ لعبة جديدة</p>` : '<button class="btn" data-do="again">لعبة جديدة</button>'}</div></div></div>`;
  },
};

// Offline, whoever holds the device runs the game. Online, the room's leader does.
const runs = () => !net || view.me.leader;
const mayHelp = (team) => runs() || view.me.team === team;
const badge = () => (net ? `<p class="badge ${TEAM[view.me.team]}">أنت مع ${esc(state.names[view.me.team])}</p>` : '');
const led = (does = 'يدير اللعبة') => (runs() ? '' : `<p class="whose">${UI.crown}${esc(view.leader)} ${does}</p>`);
// Seconds left for whoever has to move next.
const countdown = () => (view.wait === null ? '' : `<b class="count" data-count>${Math.ceil(view.wait / 1000)}</b>`);
let waitEnds = 0;
setInterval(() => {
  for (const el of app.querySelectorAll('[data-count]')) el.textContent = Math.max(0, Math.ceil((waitEnds - performance.now()) / 1000));
}, 250);
function pickStatus() {
  if (view.stage === 'start') return `الفئات جاهزة، تبدأ اللعبة بعد ${countdown()}`;
  const mine = view.choosing.some((c) => c.me), names = [0, 1].map((t) => view.choosing.filter((c) => c.team === t).map((c) => esc(c.name))).map((n) => [...new Set(n)].join('، '));
  if (mine) return `${countdown()}دورك تختار فئة لفريقك`;
  return `${countdown()}يختارون الحين: ${names.filter(Boolean).join('، ')}`;
}
const photo = (id) => `<img src="${esc(PHOTOS[id].url)}" alt="" loading="lazy" decoding="async" style="object-position:${PHOTOS[id].focus ?? '50% 50%'}">`;
const card = (c) => `<button class="cat" data-cat="${c.id}"><span class="art">${photo(c.id)}</span><small data-left="${c.id}" hidden></small><i class="stamp"></i><strong dir="auto">${c.name}</strong></button>`;
// Picture riddles are written with emoji; those are drawn big.
const broken = new Set(); // helping pictures that failed to load
const EMOJI = /(?:(?:\p{Extended_Pictographic}|[0-9]\uFE0F?\u20E3)[\uFE0F\u200D\u{1F3FB}-\u{1F3FF}]*\s*)+/gu;
const wording = (q) => esc(q.question).replace(EMOJI, (run) => `<span class="emoji">${run.trim()}</span> `);
const question = (id) => state.game.questions.find((q) => q.id === id);
const scores = () => [...state.game.log, { win: -1, aids: state.game.live }].reduce((s, l) => {
  for (const [t, , id] of spins(l.aids)) [s[t], s[1 - t]] = land([s[t], s[1 - t]], id);
  if (l.win < 0) return s;
  const points = question(l.id).level;
  s[l.win] += points * times(l.aids, l.win);
  if (l.aids?.some((a) => a[0] === l.win && a[1] === 'pit')) s[1 - l.win] -= points;
  return s;
}, [0, 0]);
function tiles(cat) {
  return LEVELS.flatMap((level) => state.game.questions.filter((q) => q.category === cat && q.level === level)).map((q) => {
    const done = state.game.log.find((l) => l.id === q.id);
    if (!done) return `<button class="tile l${q.level}" data-q="${esc(q.id)}" aria-label="${catalog[cat].name} ${q.level}">${q.level}</button>`;
    return done.win < 0 ? '<div class="tile done"><span class="sr">محد جاوب</span></div>'
      : `<div class="tile done won ${TEAM[done.win]}"><span class="sr">${esc(state.names[done.win])}</span>${MARKS[done.win]}</div>`;
  }).join('');
}

function render(moveFocus = true) {
  save();
  app.innerHTML = screens[state.screen]();
  if (moveFocus) { app.querySelector('h1')?.focus({ preventScroll: true }); scrollTo(0, 0); }
  stayAwake();
  if (state.screen === 'pick') { syncPicks(); loadCounts(); }
  if (net && view?.me.away) app.insertAdjacentHTML('beforeend', '<button class="offline" data-net="back">كنت بعيد واستلم غيرك. اضغط هنا إذا رجعت</button>');
  if (net && !linked) app.insertAdjacentHTML('beforeend', '<p class="offline" role="status">انقطع الاتصال، نحاول نرجعك للغرفة</p>');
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

/* ---------- picking: one team takes its three, then the other ---------- */
const EACH = PICK / 2;
const toPick = (team) => EACH - state.picks.filter((p) => p.team === team).length;
const nextPicker = () => (toPick(0) > 0 ? 0 : 1);
const counted = (n) => (n === 1 ? 'فئة وحدة' : n === 2 ? 'فئتين' : `${n} فئات`);
function syncPicks() {
  for (const el of app.querySelectorAll('.cat')) {
    const pick = state.picks.find((p) => p.id === el.dataset.cat);
    el.setAttribute('aria-pressed', Boolean(pick));
    el.classList.remove(...TEAM);
    if (pick) el.classList.add(TEAM[pick.team]);
    el.querySelector('.stamp').innerHTML = pick ? MARKS[pick.team] : '';
  }
  for (const t of [0, 1]) {
    const mine = state.picks.filter((p) => p.team === t);
    const tray = app.querySelector(`[data-tray="${t}"]`);
    tray.classList.toggle('on', net ? view.choosing.some((c) => c.team === t) : state.picks.length < PICK && nextPicker() === t);
    tray.innerHTML = `<b>${esc(state.names[t])}</b>${[0, 1, 2].map((i) =>
      mine[i] ? `<button class="slot art" data-cat="${mine[i].id}" aria-label="شيل ${catalog[mine[i].id].name}">${photo(mine[i].id)}</button>` : '<span class="slot"></span>').join('')}`;
  }
  if (net) {
    document.getElementById('turn').innerHTML = pickStatus();
    app.querySelector('.cats')?.closest('.sections').classList.toggle('watch', !view.choosing.some((c) => c.me));
    return;
  }
  const left = PICK - state.picks.length, start = document.getElementById('start');
  start.disabled = left > 0;
  start.textContent = left ? `باقي ${counted(left)}` : 'ابدأ اللعبة';
  document.getElementById('turn').textContent = left ? `دور ${state.names[nextPicker()]}، يختار ${counted(toPick(nextPicker()))}` : 'جاهزين';
}
let counts = null; // kept while online, where the page redraws on every move
async function loadCounts() {
  try {
    const { categories } = (net && counts) || (counts = await api(`/api/categories?group=${state.group}`));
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
    const { id, questions } = await api('/api/games', { group: state.group, categories });
    state.game = { id, categories, questions, turn: 0, log: [], open: null, live: [], helps: state.helps.map((h) => [...h]) };
    state.picks = [];
    go('board');
  } catch {
    if (state.screen !== 'pick') return;
    syncPicks();
    notice('ما قدرنا نبدأ اللعبة. تأكد من الإنترنت وحاول مرة ثانية.', 'start-again');
  }
}

/* ---------- question clock ---------- */
let endsAt = 0, frame = 0;
let busy = false; // one request at a time
async function fetchFor(path, id) {
  const g = state.game;
  if (busy) return false;
  busy = true;
  try {
    Object.assign(g.questions.find((q) => q.id === id), await api(path, { game: g.id, question: id }));
    return state.game === g;
  } catch {
    toast('ما وصلنا للسؤال. تأكد من الإنترنت وحاول مرة ثانية.');
    return false;
  } finally { busy = false; }
}
// The clock waits a moment for the picture, so nobody loses time to a slow one.
const ready = (url) => new Promise((done) => {
  const img = new Image();
  img.onload = img.onerror = done;
  img.src = url;
  setTimeout(done, 1500);
});
async function openQuestion(id) {
  const g = state.game, q = question(id);
  if (!q.question && !(await fetchFor('/api/open', id))) return;
  if (q.image) await ready(q.image.url);
  if (state.game !== g || g.open || state.screen !== 'board') return;
  if (!g.id) api('/api/seen', { group: state.group, question: id }).catch(() => {}); // saved by an older version
  state.game.open = { id, team: state.game.turn, phase: 0, left: TIMES[0] * 1000, paused: false, revealed: false };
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
  if (open.left === 0) { if (open.phase === 0 && !net) pass(); return; }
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

async function flag(reason) {
  dialog.close();
  try {
    if (net) net.send('report', { reason });
    else await api('/api/report', { game: state.game.id, question: state.game.open.id, reason });
    toast('وصل بلاغك، شكرًا');
  } catch { toast('ما وصل البلاغ. حاول مرة ثانية.'); }
}

function takeHelp(team, aid) {
  if (net) return net.send('help', { team, aid });
  const mine = state.helps[team], i = mine.indexOf(aid);
  if (i >= 0) mine.splice(i, 1);
  else if (mine.length < HELPS) mine.push(aid);
  render(false);
  app.querySelector(`[data-help=${aid}][data-team="${team}"]`)?.focus();
}

// Pressing a help again before it matters takes it back; a call has already started its minute.
function useAid(aid) {
  if (net) return net.send('aid', { aid });
  const g = state.game, t = AIDS[aid].when === 'board' ? g.turn : g.open.team;
  g.live ??= [];
  const i = g.live.findIndex((a) => a[0] === t && a[1] === aid);
  if (i >= 0) {
    if (FINAL.has(aid)) return;
    g.live.splice(i, 1);
  } else if (aid === 'roulette') {
    const spun = [t, aid, WHEEL[Math.floor(Math.random() * WHEEL.length)].id];
    g.live.push(spun);
    if (spun[2] === 'skip') Object.assign(g, { turn: 1 - t, live: spins(g.live) });
    save();
    return spin(spun);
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

/* ---------- the wheel ---------- */
const SLICE = 360 / WHEEL.length;
const at = (deg, r) => `${(100 + r * Math.sin((deg * Math.PI) / 180)).toFixed(2)} ${(100 - r * Math.cos((deg * Math.PI) / 180)).toFixed(2)}`;
function spin([t, , id]) {
  const n = WHEEL.findIndex((w) => w.id === id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  ask(`<div class="spin"><h2>${esc(state.names[t])} يدوّرون العجلة</h2><div class="wheel"><svg viewBox="0 0 200 200" aria-hidden="true">${WHEEL.map((w, i) =>
    `<path class="${w.good ? 'good' : 'bad'}" d="M100 100L${at(i * SLICE, 98)}A98 98 0 0 1 ${at((i + 1) * SLICE, 98)}z"/><text class="${w.good ? 'good' : 'bad'}" transform="rotate(${(i + 0.5) * SLICE} 100 100)" direction="ltr" text-anchor="middle">${w.label.split('|').map((line, j, all) => `<tspan x="100" y="${all.length > 1 ? 24 + j * 16 : 33}">${line}</tspan>`).join('')}</text>`).join('')}<circle class="hub" cx="100" cy="100" r="13"/></svg></div>
    <p class="fate" role="status"></p><button class="btn main wide" data-do="spun" disabled>كمّلوا</button></div>`);
  const wheel = dialog.querySelector('.wheel svg'), turn = `rotate(${360 * 6 - (n + 0.5) * SLICE}deg)`;
  const stop = () => {
    const fate = dialog.querySelector('.fate');
    if (!fate || fate.textContent) return;
    fate.textContent = WHEEL[n].text;
    dialog.querySelector('[data-do=spun]').disabled = false;
    dialog.querySelector('[data-do=spun]').focus();
  };
  wheel.style.transform = turn;
  if (calm) return stop();
  wheel.animate([{ transform: 'rotate(0deg)' }, { transform: turn }], { duration: 4200, easing: 'cubic-bezier(.12, .7, .1, 1)' }).finished.then(stop, stop);
}
dialog.addEventListener('cancel', (e) => { if (dialog.querySelector('.fate')?.textContent === '') e.preventDefault(); });

/* ---------- dialogs ---------- */
function ask(html) { dialog.innerHTML = html; if (!dialog.open) dialog.showModal(); }
const askCode = () => ask(`<form data-form="code"><h2>رمز الجمعة</h2><p>الرمز يحفظ الأسئلة اللي لعبتوها عشان ما تتكرر. اكتبه في أي جهاز ثاني وكملوا عليه.</p>
  <label>الرمز<input name="code" dir="ltr" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${state.group}"></label><p class="err" role="alert"></p>
  <div class="acts"><button class="btn main">احفظ الرمز</button><button type="button" class="btn" data-do="dismiss">رجوع</button></div></form>`);
const askQuit = () => ask(`<h2>تنهون اللعبة؟</h2><p>بتطلع النتيجة الحالية، وما تقدرون ترجعون لهاللوحة.</p>
  <div class="acts"><button class="btn main" data-do="finish">إنهاء اللعبة</button><button class="btn" data-do="dismiss">كملوا اللعب</button></div>`);

// Phones and tablets can hold one orientation; that needs full screen, and iPhones do not offer it.
const canTurn = matchMedia('(pointer: coarse)').matches && Boolean(screen.orientation?.lock && document.documentElement.requestFullscreen);
async function turnScreen(value) {
  try {
    if (value === 'auto') {
      screen.orientation.unlock();
      if (document.fullscreenElement) await document.exitFullscreen();
    } else {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      await screen.orientation.lock(value);
    }
  } catch {
    window.look.set({ turn: 'auto' });
    toast('جهازك ما يسمح بتثبيت الشاشة. لف الجوال وتتعدل اللعبة بروحها.');
  }
}
// The screen should not go to sleep in the middle of a game.
let awake = null;
async function stayAwake() {
  const wanted = Boolean(net || state.game) && document.visibilityState === 'visible';
  if (!wanted) { awake?.release().catch(() => {}); awake = null; return; }
  if (awake && !awake.released) return;
  try { awake = await navigator.wakeLock?.request('screen'); } catch { /* low battery, or not allowed */ }
}
document.addEventListener('visibilitychange', stayAwake);
function toast(text) {
  const box = document.getElementById('toasts'), el = document.createElement('p');
  el.textContent = text;
  box.append(el);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => el.remove(), 3500);
}
const PALETTES = [['classic', 'كلاسيك'], ['oasis', 'واحة'], ['sunset', 'غروب'], ['sea', 'بحر'], ['coffee', 'قهوة']];
const right = (name, p) => `<li><a href="${esc(p.page)}" target="_blank" rel="noopener">${esc(name)}</a><span dir="ltr">${esc(p.credit)}</span></li>`;
function showSettings() {
  const asked = (state.game?.questions ?? []).filter((q) => (q.image || q.proof) && state.game.log.some((l) => l.id === q.id));
  const look = window.look.get();
  const pick = (kind, value, label) => `<button data-look="${kind}" data-value="${value}" aria-pressed="${look[kind] === value}">${label}</button>`;
  ask(`<h2>الضبط</h2>
  <h3>المظهر</h3><div class="choices">${pick('mode', 'auto', 'تلقائي')}${pick('mode', 'light', 'فاتح')}${pick('mode', 'dark', 'داكن')}</div>
  ${canTurn ? `<h3>الشاشة</h3><div class="choices">${pick('turn', 'auto', 'تلقائي')}${pick('turn', 'portrait', 'طولي')}${pick('turn', 'landscape', 'عرضي')}</div>` : ''}
  <h3>الألوان</h3><div class="palettes">${PALETTES.map(([id, name]) => pick('palette', id, `<i data-swatch="${id}"></i>${name}`)).join('')}</div>
  <div class="setting"><span>رمز الجمعة <b dir="ltr">${state.group}</b></span>${state.screen === 'home' ? '<button class="btn" data-do="code">غيّر الرمز</button>' : ''}</div>
  <details class="rights"><summary>الحقوق${UI.minus}</summary><p>الصور ملك لأصحابها، وجهازك يحمّلها من مصدرها مباشرة. اضغط الاسم عشان تشوف المصدر والرخصة.</p>
  <ul class="credits">${asked.flatMap((q) => [q.image, q.proof].filter(Boolean).map((p) => right(q.question, p))).join('')}${CATEGORIES.map((c) => right(c.name, PHOTOS[c.id])).join('')}</ul></details>
  <button class="btn main wide" data-do="dismiss">تم</button>`);
}

/* ---------- online ---------- */
const REMOTE = new Set(['unopen', 'pass', 'pause', 'reveal', 'undo', 'finish', 'again']); // the leader's buttons, carried out by the room
let invited = !ONLINE ? '' : (new URLSearchParams(location.search).get('room') ?? '').toUpperCase();
let linked = true;
const SCREENS = { lobby: 'lobby', pick: 'pick', play: 'board', result: 'result' };
function enter(code) {
  offline = state;
  app.innerHTML = '<div class="screen joining"><p role="status">ندخلك الغرفة</p></div>';
  counts = null;
  linked = true;
  net = join({
    code, create: !code, group: state.group,
    onStatus({ error, connected }) {
      if (error) {
        leaveRoom('online');
        document.getElementById('room-error').textContent = error;
      } else if (connected !== linked) {
        linked = connected;
        if (view) render(false);
      }
    },
    onView(next) {
      const before = state.screen, asked = state.game?.open?.id, shown = state.game?.open?.revealed;
      announce(view, next);
      view = next;
      if (view.wait !== null) waitEnds = performance.now() + view.wait;
      state = { group: next.group, names: next.names, picks: next.picks, game: next.game, screen: next.game?.open ? 'question' : SCREENS[next.phase] };
      if (state.game?.open) setClock();
      const moved = before !== state.screen || asked !== state.game?.open?.id || shown !== state.game?.open?.revealed;
      redraw(moved);
      if (wheel) { spin(wheel); wheel = null; }
    },
  });
  history.replaceState(null, '', `?room=${net.code}`);
}
// Small notices about what changed in the room, so nobody has to ask.
let wheel = null; // a spin that just came in, shown once the page is drawn
function announce(old, now) {
  if (!old) return;
  const was = new Map(old.players.map((p) => [p.key, p]));
  for (const p of now.players) {
    if (p.me) continue;
    if (!was.has(p.key)) toast(`${p.name} دخل الغرفة`);
    else if (was.get(p.key).online !== p.online) toast(p.online ? `${p.name} رجع` : `${p.name} طلع`);
  }
  if (old.leader !== now.leader) toast(now.me.leader ? 'صرت الليدر، وأنت تدير اللعبة' : `${now.leader} صار الليدر`);
  const before = old.game?.live?.length ?? 0, live = now.game?.live ?? [];
  const turned = spins(live).find((a) => !spins(old.game?.live).some((x) => x[0] === a[0]));
  if (turned && old.game?.log.length === now.game.log.length) wheel = turned;
  if (live.length > before && old.game?.log.length === now.game.log.length) {
    if (live.at(-1)[1] === 'roulette') wheel ??= live.at(-1);
    else toast(`${now.names[live.at(-1)[0]]} استخدموا «${AIDS[live.at(-1)[1]].name}»`);
  }
  const mine = (v) => v.choosing.some((c) => c.me);
  if (mine(now) && !mine(old)) { toast('دورك: اختر فئة لفريقك'); navigator.vibrate?.(180); }
}
// A move by someone else must not wipe what this player is typing, or jump the page.
function redraw(moved) {
  const el = document.activeElement, key = el?.dataset?.key, typed = Object.fromEntries([...app.querySelectorAll('[data-key]')].map((i) => [i.dataset.key, i.value]));
  const at = key && [el.selectionStart, el.selectionEnd], y = scrollY;
  render(moved);
  if (moved) return;
  for (const i of app.querySelectorAll('[data-key]')) if (typed[i.dataset.key] !== undefined && (!i.dataset.key.startsWith('team-') || i.dataset.key === key)) i.value = typed[i.dataset.key];
  const again = key && app.querySelector(`[data-key="${key}"]`);
  if (again) { again.focus({ preventScroll: true }); again.setSelectionRange(...at); }
  scrollTo(0, y);
}
function leaveRoom(screen = 'home') {
  net?.leave();
  net = view = null;
  if (offline) state = offline;
  offline = counts = null;
  invited = '';
  history.replaceState(null, '', location.pathname);
  go(screen);
}
async function shareRoom(button) {
  const url = `${location.origin}/?room=${net.code}`;
  try {
    if (navigator.share) await navigator.share({ title: 'على طرف لساني', text: `ادخلوا غرفتنا، الرمز ${net.code}`, url });
    else { await navigator.clipboard.writeText(url); button.querySelector('span').textContent = 'انتسخ الرابط'; }
  } catch { /* closed the share sheet */ }
}

/* ---------- actions ---------- */
const actions = {
  home: () => go('home'),
  create: () => go('create'),
  setup: () => go('setup'),
  resume: () => { if (state.game.open) setClock(); go(state.game.open ? 'question' : state.game.log.length === state.game.questions.length ? 'result' : 'board'); },
  online: () => go('online'),
  leave: () => leaveRoom(),
  share: shareRoom,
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
  undo: () => { const g = state.game, last = g.log.pop(); g.turn = last.turn; g.live = respun(last.aids, g.live); render(); },
  unopen: () => { const g = state.game; g.open = null; g.live = unused(g.live); go('board'); },
  spun: () => { dialog.close(); render(false); },
  pass,
  pause: () => {
    const { open } = state.game;
    open.paused = !open.paused;
    if (!open.paused) setClock();
    render(false);
    app.querySelector('[data-do=pause]').focus();
  },
  reveal: async () => {
    const g = state.game, { open } = g;
    if (!question(open.id).answer && !(await fetchFor('/api/reveal', open.id))) return;
    if (g.open !== open) return;
    open.revealed = true;
    if (state.screen === 'question') render(); else save();
  },
  flag: () => ask(`<div><h2>وش الغلط بالسؤال؟</h2><div class="reasons">${Object.entries(REASONS).map(([id, text]) => `<button class="btn" data-reason="${id}">${text}</button>`).join('')}</div><button class="btn wide" data-do="dismiss">رجوع</button></div>`),
};
document.addEventListener('click', (e) => {
  const el = e.target.closest('button');
  if (!el || el.disabled) return;
  const { do: action, cat, q, win, look: kind, value, aid, help } = el.dataset;
  if (el.dataset.reason) return flag(el.dataset.reason);
  if (aid) return useAid(aid);
  if (help) return takeHelp(Number(el.dataset.team), help);
  if (kind) {
    window.look.set({ [kind]: value });
    if (kind === 'turn') turnScreen(value);
    for (const b of dialog.querySelectorAll(`[data-look=${kind}]`)) b.setAttribute('aria-pressed', b === el);
  } else if (action && net && REMOTE.has(action)) { dialog.close(); net.send(action); } else if (action) actions[action](el);
  else if (el.dataset.net) net.send(el.dataset.net, { team: Number(el.dataset.team) });
  else if (q) { if (!net) openQuestion(q); else if (runs()) net.send('open', { id: q }); }
  else if (win) { if (net) net.send('award', { win: Number(win) }); else award(Number(win)); }
  else if (cat && net) net.send('pick', { id: cat });
  else if (cat) {
    const i = state.picks.findIndex((p) => p.id === cat);
    if (i >= 0) state.picks.splice(i, 1);
    else if (state.picks.length < PICK) state.picks.push({ id: cat, team: nextPicker() });
    save();
    syncPicks();
  }
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') net?.wake(); });
app.addEventListener('focusin', (e) => { if (e.target.dataset.name !== undefined) e.target.select(); });
app.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.target.dataset.name !== undefined || e.target.dataset.teamName !== undefined)) e.target.blur(); });
app.addEventListener('change', (e) => { if (e.target.dataset.teamName !== undefined) net.send('name', { team: Number(e.target.dataset.teamName), name: e.target.value }); });
app.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = new FormData(e.target, e.submitter);
  player.name = data.get('player').trim();
  const code = data.get('room').trim().toUpperCase();
  if (data.get('go') === 'create') enter();
  else if (ROOM.test(code)) enter(code);
  else document.getElementById('room-error').textContent = 'الرمز 5 خانات، حروف إنجليزية وأرقام.';
});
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
  if ('helper' in img.dataset) return img.closest('.qbody').classList.remove('with-shot'), broken.add(img.src), img.parentElement.remove();
  img.parentElement.classList.add('missing');
  const tries = Number(img.dataset.tries ?? 0);
  if (tries === 3) return;
  img.dataset.tries = tries + 1;
  setTimeout(() => { img.src = img.src; }, 1500 * (tries + 1));
}, true);
app.addEventListener('load', ({ target }) => { if (target.tagName === 'IMG') target.parentElement.classList.remove('missing'); }, true);

// Names saved before the teams were renamed.
state.names = state.names.map((n, t) => (/^فريق (صاد|عين)$/.test(n) ? DEFAULT_NAMES[t] : n));
// A reload keeps the place; a new visit opens on the home page, which offers the unfinished game.
let here = false;
try { here = Boolean(sessionStorage.getItem('here')); sessionStorage.setItem('here', '1'); } catch { /* private mode */ }
if (!here || !screens[state.screen]) state.screen = 'home';
if (state.game?.open) setClock();
if (ROOM.test(invited)) state.screen = 'online';
if (ROOM.test(invited) && player.name) enter(invited);
else render();
