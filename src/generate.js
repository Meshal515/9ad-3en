import { CATEGORIES, LEVELS, SECTIONS } from '../public/categories.js';
import { QUESTIONS, hash } from './questions.js';
import { SOURCES, findImage, wikipediaPictures } from './images.js';
import { BRIEFS } from './briefs.js';

const MIX = [14, 9, 7]; // drafts per run, most for the level with the fewest questions
const LOW_GAMES = 3; // an active group with fewer fresh games than this puts a category first
const TARGET = 50; // questions per level every category is grown to, i.e. 25 games
const LIMIT = 100; // never grow past this, whoever is playing
const ACTIVE = 14 * 24 * 60 * 60 * 1000;

const STOP = new Set(['وش', 'اي', 'من', 'مين', 'في', 'ما', 'كم', 'وين', 'اسم', 'اللي', 'هو', 'هي', 'على', 'عن', 'رتب']);
const words = (s) =>
  s.normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640\u0300-\u036f\u0653-\u0655]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter((w) => w && !STOP.has(w));
const signature = (q) => ({ words: new Set(words(q.question)), answer: words(q.answer).join(' ') });
const LETTERS = Object.fromEntries('الألف:ا الباء:ب التاء:ت الثاء:ث الجيم:ج الحاء:ح الخاء:خ الدال:د الذال:ذ الراء:ر الزاي:ز السين:س الشين:ش الصاد:ص الضاد:ض الطاء:ط الظاء:ظ العين:ع الغين:غ الفاء:ف القاف:ق الكاف:ك اللام:ل الميم:م النون:ن الهاء:ه الواو:و الياء:ي'.split(' ').map((p) => p.split(':')));
// Letter categories: the answer really has to start with the letter asked for.
export function letterFits(question, answer) {
  const wanted = question.match(/^حرف (?:ال)?([\p{L}]+)\s*[:：]/u)?.[1];
  if (!wanted) return false;
  if (/^[a-z]$/i.test(wanted)) return answer.trim()[0]?.toLowerCase() === wanted.toLowerCase();
  const letter = LETTERS[`ال${wanted}`] ?? (wanted.length === 1 ? wanted : null);
  const first = (w) => w.replace(/[أإآ]/g, 'ا')[0];
  return Boolean(letter) && (first(answer.trim()) === first(letter) || first(answer.trim().replace(/^ال/, '')) === first(letter));
}
export function similar(a, b) {
  let shared = 0;
  for (const w of a.words) if (b.words.has(w)) shared++;
  const score = shared / (a.words.size + b.words.size - shared || 1);
  return score >= 0.6 || (score >= 0.25 && a.answer === b.answer);
}

export const SCALE = `ميزان الصعوبة، والفرق بين المستويات لازم يكون واضح ومنطقي:
- 200: من كل 100 مهتم بالفئة، 50 إلى 80 يعرفونها بعد لحظة تفكير. نوّعها بين الأسهل والأصعب شوي. مو بديهية. مثال: «إسطنبول أكبر مدينة في تركيا، بس وش العاصمة؟»
- 400: 35 إلى 49 من 100 يعرفونها. مثال: «أي نهر يمر بفيينا وبودابست وبلغراد؟»
- 600: 20 إلى 34 من 100 يعرفونها. صعبة، لكن لازم يكون في الجلسة واحد يقدر يجاوبها. مثال: «أكبر مسطح ملحي في العالم، بأي دولة؟» أو «وش العاصمة الدستورية لبوليفيا؟»
أمثلة على الغلط في 600: لامبورغيني وسؤال «وش الشركة؟» سهل جدًا. علم ساو تومي وبرينسيبي أو سيارة توكر 48 مستحيل على الناس العاديين. الـ600 بينهم: شي سمعوا عنه لكن يحتاج يتذكرونه.
القاعدة الذهبية: إذا انكشف الجواب لازم الجلسة تقول «إيييه صح!»، مو «وش هذي؟». مثال الأعلام: البرتغال 200، النرويج 400، سريلانكا أو كينيا 600، ساو تومي مرفوض.
ممنوع نهائيًا الأسئلة الإعجازية: معلومة ما يحفظها أحد حتى المتعمق، مثل «بأي دقيقة طلعت الشخصية؟» أو رقم الحلقة أو تاريخ يوم محدد أو رقم إحصائي دقيق. الصعب لازم يكون فيه ناس يعرفونه ويفرحون فيه.`;

// The judge estimates how many of 100 interested players would know the answer,
// and the level follows from that. Obvious and impossible questions get none.
export const levelFor = (knows) => (knows > 80 || knows < 20 ? null : knows >= 50 ? 200 : knows >= 35 ? 400 : 600);
const KNOWS = (name) => `knows: تخيل 100 شاب خليجي بين 18 و35 مهتمين بفئة «${name}» واختاروها بأنفسهم. كم واحد منهم يجاوب صح خلال دقيقة بدون بحث؟ كن واقعي واستخدم المدى كامل، وقارن الأسئلة ببعضها. للقياس:
- 98: «اللاند كروزر من أي شركة؟». 94: «إسطنبول أكبر مدينة في تركيا، بس وش العاصمة؟»
- 77: «وش الدولة الوحيدة اللي علمها مو مستطيل ولا مربع؟». 45: «أي شركة سيارات خارقة كان مؤسسها يصنع حراثات؟»
- 38: «وش اسم سباق الـ24 ساعة المشهور في فرنسا؟». 16: «في الفورمولا 1، أي سيارة اشتهرت بلقب سيارة المروحة؟»
- علم البرتغال 85، علم النرويج 50، علم سريلانكا 28، علم ساو تومي 8.
- 6: صورة سيارة توكر 48 وسؤال عن موديلها. 0-3: تفصيلة إعجازية ما يحفظها أحد.`;

// Balance is the heart of the game, so three independent estimates are averaged,
// each seeing the questions in a different order.
export async function grade(env, name, questions) {
  const votes = await Promise.all([1, 2, 3].map(async () => {
    const order = questions.map((_, i) => i).sort(() => Math.random() - 0.5);
    const items = await ask(env, 'grades', { n: { type: 'integer' }, knows: { type: 'integer' } }, KNOWS(name),
      order.map((i) => `${i}. ${isPicture(questions[i]) ? '(مع صورة) ' : ''}${questions[i].question} (${questions[i].answer})`).join('\n'));
    return new Map(items.map((v) => [v.n, v.knows]));
  }));
  return questions.map((_, i) => {
    const seen = votes.map((v) => v.get(i)).filter((v) => v !== undefined);
    return seen.length ? Math.round(seen.reduce((a, b) => a + b) / seen.length) : 0;
  });
}

const PICTURE_RULE = `قاعدة الصور: الصورة للسؤال اللي يحتاجها فقط، يعني اللاعب ما يقدر يجاوب بدونها.
- يحتاج صورة: «هالغلاف من أي موسم؟»، «هالشخصية وش اسمها؟»، «هالشخصية ظهرت بأي آرك؟»، «هالمشهد من أي فيلم؟»، «هالسيارة وش موديلها؟»، «هالشعار لأي شركة؟»، «هالمعلم في أي مدينة؟».
- ما يحتاج صورة: «وش عاصمة كندا؟» وأي سؤال نصه يكفي. هذا source يكون none وquery فاضي.
إذا السؤال وصف لشخصية أو مكان أو سيارة أو لحظة، اقلبه سؤال صورة بدل الوصف. مثال: بدل «فارس مدرع يحمل مطرقة في أوفر واتش» حط صورته واسأل «وش اسم هالشخصية ومن أي لعبة؟».
نوّع بين أسئلة الصور: اسم الشخصية، الآرك، اللحظة، المكان، الموديل. وصعوبتها من شهرة الموضوع: بطل معروف 200، شخصية ثانوية 400، شخصية قليل اللي يتذكرها 600.
إذا السؤال يحتاج صورة، حدد source وquery (بالإنجليزي، اسم واحد دقيق لموضوع الصورة):
- anilist_character: شخصية أنمي، وأضف اسم الأنمي بعد | مثل «Pain | Naruto». anilist_anime: غلاف موسم أنمي بعنوانه الدقيق، مثل «Shingeki no Kyojin Season 3».
- cinemeta_episode: لقطة من حلقة محددة من مسلسل أو أنمي، بصيغة «Breaking Bad | 4x13». ممتازة لـ«هاللحظة من أي آرك؟» و«وش صار بعد هاللقطة؟» و«هاللقطة من أي مسلسل؟».
- cinemeta_movie: مشهد من فيلم بعنوانه الإنجليزي.
- steam_game: لقطة من لعبة فيديو على Steam، لـ«هاللقطة من أي لعبة؟».
- flag: علم دولة، بكود الدولة من حرفين مثل pt.
- wikipedia: أي شي ثاني (سيارة، مكان، حيوان، أكلة، ملعب، شعار)، بعنوان مقالته الإنجليزية بالضبط.
ممنوع: سؤال «مين هالشخص؟» عن شخص حقيقي، وصور لأنبياء أو صحابة، وأي صورة الإجابة مكتوبة عليها، وتكرار نفس الصورة.`;
const QUALITY = 'picture_score من 1 إلى 5 لأسئلة الصور (و0 لغيرها). 5: ممتازة، طبيعية وواضحة، وموضوعها هو المطلوب بالضبط. 1: غريبة، تركيب فني، إنفوجرافيك، عليها كتابة أجنبية تشتت، مشوشة، معتمة، أو لشي ثاني. إذا الإجابة مكتوبة عليها عطها 1. كن صارم جدًا.';
const MIN_SCORE = 4;
const WRITER = `تكتب أسئلة للعبة جماعية بين فريقين، باللهجة الخليجية البيضاء. الميزان أهم شي.

${SCALE}

قواعد:
- لا تكتب سؤال جاف مثل «وش عاصمة كذا؟» أو «وش النهر اللي يمر بكذا؟». حط لمحة أو مفارقة أو موقف يخلي السؤال ممتع.
- كل سؤال له إجابة وحدة قصيرة مؤكدة ما تتغير مع الوقت. لا تسأل عن «الحالي» أو «آخر».
- كل سؤال من صلب الفئة نفسها. لا تطلع عنها أبدًا، ولا لشي قريب منها.
- إذا مو متأكد 100% من المعلومة، لا تكتب السؤال.
- نوّع الزوايا والصيغ: شخص، مكان، رقم، سبب، وصف، موقف. ولا تكرر نفس الإجابة.
- السؤال قصير ومباشر: 12 كلمة أو أقل، بدون مقدمات ولا حشو (أسئلة الترتيب والألغاز تطول إذا لازم).
- لا تكشف الإجابة في السؤال، ولا تستخدم خيارات.
- الأسماء كلها بالعربي. وإذا الاسم يُعرف بالإنجليزي أكثر، اكتبه بين قوسين بعد العربي: «سايتاما (Saitama)».
- الإسلاميات: المتفق عليه فقط.

${PICTURE_RULE}

في الفئات اللي تنفع لها الصور (أنمي، أفلام، مسلسلات، ألعاب، سيارات، جغرافيا، أكلات، ملاعب)، خل نص الأسئلة تقريبًا أسئلة صور، موزعة على 200 و400 و600. وفي غيرها لا تجبر صورة.`;

const picture = { source: { type: 'string', enum: ['none', ...Object.keys(SOURCES)] }, query: { type: 'string' } };
const isPicture = (q) => Boolean(q.image || (q.source && q.source !== 'none'));
const see = (items) => items.flatMap(({ n, url }) => [{ type: 'text', text: `صورة ${n}:` }, { type: 'image_url', image_url: { url, detail: 'low' } }]);

export async function ask(env, name, properties, system, user) {
  const item = { type: 'object', additionalProperties: false, required: Object.keys(properties), properties };
  const schema = { type: 'object', additionalProperties: false, required: ['items'], properties: { items: { type: 'array', items: item } } };
  const request = () => fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${env.OPENAI_API_KEY}` },
    body: JSON.stringify({
      model: env.OPENAI_MODEL,
      service_tier: 'flex', // half price, slower
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      response_format: { type: 'json_schema', json_schema: { name, strict: true, schema } },
    }),
  });
  let res = await request();
  // Flex refuses work when OpenAI is busy; that is not billed, so wait and retry.
  for (let i = 1; res.status === 429 && i <= 5; i++) {
    if ((await res.clone().text()).includes('insufficient_quota')) break;
    await new Promise((r) => setTimeout(r, i * 4000));
    res = await request();
  }
  if (!res.ok) throw new Error(`OpenAI ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json(), choice = data.choices[0];
  // gpt-6-luna list price: $0.10 in and $0.50 out per million tokens, half of that on Flex.
  const rate = data.service_tier === 'flex' ? 0.5 : 1;
  env.spent = (env.spent ?? 0) + (data.usage.prompt_tokens * 0.1 + data.usage.completion_tokens * 0.5) * rate;
  if (choice.finish_reason !== 'stop' || !choice.message.content) throw new Error(`OpenAI stopped early: ${choice.finish_reason}`);
  return JSON.parse(choice.message.content).items;
}

// The category an active group is closest to finishing; otherwise the smallest bank.
export async function neediest(db, now = Date.now()) {
  const [{ results: ai }, { results: plays }] = await db.batch([
    db.prepare("SELECT id, category, level FROM ai_questions WHERE status = 'active'"),
    db.prepare('SELECT group_code, question_id FROM plays WHERE group_code IN (SELECT group_code FROM plays GROUP BY group_code HAVING MAX(played_at) > ?)').bind(now - ACTIVE),
  ]);
  const total = {}, opened = {}, of = new Map();
  for (const q of [...QUESTIONS, ...ai]) {
    const key = `${q.category} ${q.level}`;
    of.set(q.id, key);
    total[key] = (total[key] ?? 0) + 1;
  }
  for (const p of plays) {
    const key = of.get(p.question_id);
    if (key) ((opened[key] ??= {})[p.group_code] = (opened[key][p.group_code] ?? 0) + 1);
  }
  const ranked = CATEGORIES.map(({ id }) => {
    const sizes = LEVELS.map((l) => total[`${id} ${l}`] ?? 0);
    const fresh = LEVELS.map((l, i) => sizes[i] - Math.max(0, ...Object.values(opened[`${id} ${l}`] ?? {})));
    return { id, size: Math.min(...sizes), games: Math.floor(Math.min(...fresh) / 2) };
  }).filter((c) => c.size < LIMIT && (c.games < LOW_GAMES || c.size < TARGET));
  ranked.sort((a, b) => a.games - b.games || a.size - b.size);
  return ranked[0]?.id ?? null;
}

export async function generate(env, category, { picturesOnly = false } = {}) {
  const { results: remembered } = await env.DB
    .prepare('SELECT id, question, answer, level, image, status FROM ai_questions WHERE category = ? ORDER BY created_at').bind(category).all();
  const stored = new Set(remembered.map((q) => q.id));
  const memory = [...QUESTIONS.filter((q) => q.category === category && !stored.has(q.id)), ...remembered];
  const size = (l) => memory.filter((q) => q.level === l && q.status !== 'rejected').length;
  const wanted = [...LEVELS].sort((a, b) => size(a) - size(b)).map((l, i) => `${MIX[i]} أسئلة بمستوى ${l}`).join('، ');
  const section = SECTIONS.find((s) => s.categories.some((c) => c.id === category));
  const { name } = section.categories.find((c) => c.id === category);

  const written = await ask(env, 'questions', { level: { type: 'integer', enum: LEVELS }, question: { type: 'string' }, answer: { type: 'string' }, ...picture }, WRITER,
    `القسم: ${section.name}\nالفئة: ${name}\n${BRIEFS[category] ? `نطاق الفئة: ${BRIEFS[category]}\n` : ''}اكتب ${wanted}.${picturesOnly ? ' كلها أسئلة تحتاج صورة.' : ''}\n\nذاكرتك: هذي أسئلة سبق وانكتبت أو انرفضت. لا تكررها ولا تسأل عن نفس المعلومة بصياغة ثانية:\n${memory.map((q) => `- ${q.question} (${q.answer})`).join('\n')}`);

  // Drop repeats first, then look up a real picture for each draft that is left.
  const known = memory.map(signature);
  const drafts = written.filter((q) => {
    const sig = signature(q);
    // "Who is this character?" repeats by design; there the answer is what must be new.
    const repeat = isPicture(q) ? known.some((k) => k.answer === sig.answer) : known.some((k) => similar(k, sig));
    if (!q.question.trim() || !q.answer.trim() || repeat) return false;
    known.push(sig);
    return true;
  });
  const used = new Set(memory.flatMap((q) => (q.image ? [(typeof q.image === 'string' ? JSON.parse(q.image) : q.image).url] : [])));
  const titles = drafts.filter((q) => q.source === 'wikipedia').map((q) => q.query.trim());
  const wiki = await wikipediaPictures(titles).catch(() => new Map());
  const images = [];
  for (const q of drafts) images.push(isPicture(q) ? await findImage(q, used, wiki) : null);
  const shown = drafts.flatMap((q, n) => (images[n] ? [{ n, url: images[n].url }] : []));

  // A second pass answers without seeing the answer; a third compares the two
  // and hunts for mistakes.
  const blind = await ask(env, 'answers', { n: { type: 'integer' }, answer: { type: 'string' }, single_answer: { type: 'boolean' }, sure: { type: 'boolean' } },
    'جاوب على كل سؤال باختصار. الأسئلة اللي لها صورة، جاوب من الصورة. single_answer خطأ إذا السؤال غامض أو يقبل أكثر من إجابة. sure خطأ إذا مو متأكد.',
    [{ type: 'text', text: `الفئة: ${name}\n${drafts.map((q, n) => `${n}. ${q.question}`).join('\n')}` }, ...see(shown)]);
  const answers = new Map(blind.map((b) => [b.n, b]));
  const verdicts = await ask(env, 'verdicts', { n: { type: 'integer' }, problem: { type: 'string' }, flawed: { type: 'boolean' }, same: { type: 'boolean' }, picture_score: { type: 'integer' } },
    `راجع كل سؤال كمدقق حقائق متشدد. اكتب في problem أي معلومة غلط أو مشكوك فيها داخل نص السؤال نفسه (اسم، علاقة، لقب، ترتيب أحداث)، أو إذا النص يكشف الإجابة، أو صياغته ركيكة، أو السؤال برا فئة «${name}»${BRIEFS[category] ? ` (${BRIEFS[category]})` : ''}، أو سؤال إعجازي ما يحفظه أحد. إذا ما فيه شي اتركه فاضي. flawed صح إذا فيه مشكلة أو مو متأكد.
بعدها قارن الإجابتين: same صح فقط إذا معناهم واحد.
${QUALITY}`,
    [{ type: 'text', text: drafts.map((q, n) => `${n}. ${isPicture(q) ? '(سؤال صورة) ' : ''}السؤال: ${q.question}\nالأولى: ${q.answer}\nالثانية: ${answers.get(n)?.answer ?? ''}`).join('\n') }, ...see(shown)]);
  const judged = new Map(verdicts.map((v) => [v.n, v]));

  const knows = await grade(env, name, drafts);

  const rows = drafts.map((q, n) => {
    const check = answers.get(n), verdict = judged.get(n);
    const image = verdict?.picture_score >= MIN_SCORE ? images[n] : null;
    const level = levelFor(knows[n]);
    const ok = level && (!category.startsWith('letters') || letterFits(q.question, q.answer)) && check?.sure && check.single_answer && verdict?.same && !verdict.flawed && (image || !isPicture(q));
    return {
      id: hash(`${category}:${q.question}:${isPicture(q) ? q.answer : ''}`), level: level ?? q.level, question: q.question, answer: q.answer,
      image: image && JSON.stringify(image), status: ok ? 'active' : 'rejected',
    };
  });
  if (rows.length) {
    const insert = env.DB.prepare('INSERT OR IGNORE INTO ai_questions (id, category, level, question, answer, image, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    await env.DB.batch(rows.map((q) => insert.bind(q.id, category, q.level, q.question, q.answer, q.image, q.status, Date.now())));
  }
  return { category, written: written.length, saved: rows.filter((r) => r.status === 'active').length, rejected: rows.filter((r) => r.status === 'rejected').length, repeats: written.length - rows.length, rows };
}
