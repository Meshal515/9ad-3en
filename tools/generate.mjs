// Generates a varied question bank with OpenAI and writes it as a D1 migration.
//   node tools/generate.mjs geography          one category
//   node tools/generate.mjs --all              every category
//   node tools/generate.mjs --all --dry-run    print the plan, call nothing
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { CATEGORIES, LEVELS } from '../public/categories.js';
import { toSql } from './sql.mjs';

const MODEL = process.env.OPENAI_MODEL ?? 'gpt-6-luna';
const BASE = process.env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1';
const PER_LEVEL = 20;
const DIR = new URL('../migrations/', import.meta.url);

// Variety comes from here: every topic gets the same share of each category.
const TOPICS = {
  football: ['كأس العالم', 'دوري أبطال أوروبا', 'الدوري الإنجليزي', 'الدوري الإسباني', 'الدوري الإيطالي والألماني', 'منتخبات أمريكا الجنوبية', 'كورة أفريقيا وآسيا', 'حراس ومدافعين', 'مدربين', 'ملاعب وأندية وألقابها', 'قوانين اللعبة', 'أرقام قياسية تاريخية'],
  'gulf-football': ['كأس الخليج', 'الدوري السعودي', 'الدوري الكويتي', 'الدوري الإماراتي', 'الدوري القطري', 'كورة عمان والبحرين والعراق', 'الخليج في كأس العالم', 'الخليج في كأس آسيا', 'أساطير خليجية', 'ملاعب خليجية', 'ألقاب الأندية', 'دوري أبطال آسيا'],
  geography: ['عواصم', 'أعلام', 'أنهار وبحيرات', 'جبال وصحاري', 'جزر', 'مضايق وبحار', 'مدن عالمية', 'الوطن العربي', 'الخليج', 'حدود الدول', 'لغات وعملات', 'معالم مشهورة'],
  history: ['حضارات قديمة', 'الدولة الأموية والعباسية', 'الأندلس', 'الدولة العثمانية', 'الجزيرة العربية والخليج', 'مصر والشام', 'الحربين العالميتين', 'أوروبا', 'آسيا وأفريقيا', 'مستكشفين', 'اختراعات غيرت التاريخ', 'القرن العشرين'],
  islam: ['سور القرآن', 'قصص الأنبياء', 'السيرة النبوية', 'الصحابة', 'أمهات المؤمنين والصحابيات', 'غزوات', 'أركان الإسلام والإيمان', 'الحج والعمرة', 'رمضان والصيام', 'مساجد', 'علماء المسلمين', 'كلمات ومعاني قرآنية متفق عليها'],
  science: ['جسم الإنسان', 'حيوانات', 'نباتات', 'فضاء', 'كيمياء', 'فيزياء', 'علماء', 'طقس وأرض', 'بحار', 'حواسيب وتقنية', 'طب واكتشافات', 'رياضيات'],
  screen: ['أفلام هوليوود', 'أفلام رسوم متحركة', 'مسلسلات خليجية', 'مسلسلات عربية', 'أفلام مصرية', 'مسلسلات أجنبية', 'أبطال خارقين', 'مخرجين', 'جوائز الأوسكار', 'شخصيات شهيرة', 'سينما عالمية', 'مسرحيات خليجية'],
  anime: ['ون بيس', 'ناروتو', 'دراغون بول', 'هجوم العمالقة', 'قاتل الشياطين', 'هنتر', 'المحقق كونان', 'ستوديو غيبلي', 'أنمي سبيستون القديم', 'أنمي رياضي', 'مؤلفين واستوديوهات', 'أنمي حديث'],
  games: ['نينتندو', 'بلايستيشن', 'إكس بوكس', 'ألعاب تصويب', 'ألعاب رياضية', 'عالم مفتوح', 'ألعاب رعب', 'ألعاب قديمة', 'ألعاب جوال', 'ألعاب تقمص أدوار', 'شخصيات', 'شركات ومطورين'],
  food: ['أكلات خليجية', 'أكلات شامية', 'أكلات مصرية ومغاربية', 'مطبخ آسيوي', 'مطبخ إيطالي وأوروبي', 'مطبخ لاتيني', 'حلويات', 'بهارات', 'فواكه وخضار', 'قهوة وشاي', 'أجبان وخبز', 'طرق الطبخ'],
  cars: ['شعارات', 'شركات يابانية وكورية', 'شركات ألمانية', 'شركات أمريكية', 'شركات إيطالية وبريطانية', 'فورمولا 1', 'سيارات كلاسيكية', 'سيارات خارقة', 'سيارات كهربائية', 'أجزاء السيارة', 'سيارات أفلام', 'راليات وسباقات'],
  riddles: ['أمثال خليجية', 'أمثال عربية فصيحة', 'أمثال شامية ومصرية', 'ألغاز منطقية', 'ألغاز كلمات', 'ألغاز حساب ذهني', 'وش الشي اللي', 'ألغاز عائلة وقرابة', 'معاني كلمات خليجية قديمة', 'أضداد ومفردات', 'أبيات شعر مشهورة وقائليها', 'حكم مشهورة'],
};

async function ask(name, properties, system, user, tries = 4) {
  const item = { type: 'object', additionalProperties: false, required: Object.keys(properties), properties };
  const schema = { type: 'object', additionalProperties: false, required: ['items'], properties: { items: { type: 'array', items: item } } };
  for (let i = 1; ; i++) {
    const res = await fetch(`${BASE}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
        response_format: { type: 'json_schema', json_schema: { name, strict: true, schema } },
      }),
    });
    if (res.ok) {
      const data = await res.json(), choice = data.choices[0];
      tokens += data.usage?.total_tokens ?? 0;
      if (choice.finish_reason !== 'stop' || !choice.message.content) throw new Error(`Incomplete reply: ${choice.finish_reason}`);
      return JSON.parse(choice.message.content).items;
    }
    const text = await res.text();
    if (i === tries || (res.status !== 429 && res.status < 500) || text.includes('insufficient_quota')) throw new Error(`OpenAI ${res.status}: ${text}`);
    await new Promise((r) => setTimeout(r, 2 ** i * 1000));
  }
}
let tokens = 0;
const str = { type: 'string' }, int = { type: 'integer' }, bool = { type: 'boolean' };

export const words = (s) =>
  s.normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640\u0300-\u036f]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ')
    .filter((w) => !['وش', 'اي', 'من', 'في', 'ما', 'كم', 'وين', 'اسم', 'اللي', 'هو', 'هي', 'على'].includes(w));
export function similar(a, b) {
  const x = new Set(words(a.question)), y = new Set(words(b.question));
  const shared = [...x].filter((w) => y.has(w)).length;
  const score = shared / (x.size + y.size - shared || 1);
  return score >= 0.6 || (score >= 0.3 && words(a.answer).join(' ') === words(b.answer).join(' '));
}

const WRITER = `تكتب أسئلة للعبة جماعية بين فريقين باللهجة الخليجية البيضاء.
- كل سؤال له إجابة وحدة قصيرة، مؤكدة وثابتة ما تتغير مع الوقت. لا تسأل عن «الحالي» أو «آخر».
- إذا مو متأكد 100% من المعلومة، لا تكتب السؤال.
- نوّع الصيغة: شخص، مكان، رقم، سبب، كمّل، وصف وتخمين. لا تبدأ الأسئلة بنفس الكلمة.
- نوّع الإجابات: لا تكرر نفس الإجابة.
- 200 يعرفها أغلب الناس، 400 تبي معرفة، 600 صعبة على المتابع لكن عادلة.
- لا تكشف الإجابة في السؤال، ولا تستخدم صور أو خيارات.
- بالإسلاميات: المتفق عليه فقط، بدون مسائل خلافية.`;

async function makeCategory(category, existing) {
  const kept = existing.filter((q) => q.category === category);
  const fresh = [];
  for (let start = 0; start < 12; start += 3) {
    const topics = TOPICS[category].slice(start, start + 3);
    const avoid = [...kept, ...fresh].map((q) => `- ${q.question} (${q.answer})`).join('\n');
    const drafts = await ask('questions', { topic: str, level: { type: 'integer', enum: LEVELS }, question: str, answer: str }, WRITER,
      `الفئة: ${CATEGORIES.find((c) => c.id === category).name}\nالمواضيع: ${topics.join('، ')}\nاكتب 3 أسئلة لكل موضوع في كل مستوى (200 و400 و600)، يعني 27 سؤال.\n\nلا تكرر هذي ولا معناها:\n${avoid || 'لا يوجد'}`);
    // A second pass answers without seeing the answer; a third compares the two.
    const blind = await ask('answers', { n: int, answer: str, single_answer: bool, sure: bool },
      'جاوب على كل سؤال باختصار. single_answer خطأ إذا السؤال يقبل أكثر من إجابة أو غامض. sure خطأ إذا مو متأكد.',
      drafts.map((q, n) => `${n}. ${q.question}`).join('\n'));
    const byN = new Map(blind.map((b) => [b.n, b]));
    const verdict = await ask('verdicts', { n: int, same: bool }, 'قارن الإجابتين لكل سؤال: same صح فقط إذا معناهم واحد.',
      drafts.map((q, n) => `${n}. السؤال: ${q.question}\nالأولى: ${q.answer}\nالثانية: ${byN.get(n)?.answer ?? ''}`).join('\n'));
    const same = new Set(verdict.filter((v) => v.same).map((v) => v.n));
    drafts.forEach((q, n) => {
      const b = byN.get(n);
      if (!b?.sure || !b.single_answer || !same.has(n) || !topics.includes(q.topic)) return;
      if ([...kept, ...fresh].some((o) => similar(o, q))) return;
      if (fresh.filter((o) => o.topic === q.topic && o.level === q.level).length >= 2) return;
      fresh.push({ ...q, category });
    });
  }
  // Take one per topic before taking a second from any.
  return LEVELS.flatMap((level) => {
    const seen = {};
    return fresh.filter((q) => q.level === level).map((q) => [(seen[q.topic] = (seen[q.topic] ?? 0) + 1), q])
      .sort((a, b) => a[0] - b[0]).slice(0, PER_LEVEL).map(([, q]) => q);
  });
}

function existingQuestions() {
  const row = /^\('((?:[^']|'')*)', '([^']*)', (\d+), (?:NULL|'(?:[^']|'')*'), '((?:[^']|'')*)', '((?:[^']|'')*)'\)[,;]$/gm;
  return readdirSync(DIR).filter((f) => f.endsWith('.sql')).flatMap((f) =>
    [...readFileSync(new URL(f, DIR), 'utf8').matchAll(row)].map((m) => ({ category: m[2], level: +m[3], question: m[4].replaceAll("''", "'"), answer: m[5].replaceAll("''", "'") })));
}

const args = process.argv.slice(2);
const chosen = args.includes('--all') ? CATEGORIES.map((c) => c.id) : args.filter((a) => !a.startsWith('--'));
if (!chosen.length || chosen.some((c) => !TOPICS[c])) {
  console.error(`Usage: node tools/generate.mjs <category...> | --all [--dry-run]\nCategories: ${Object.keys(TOPICS).join(', ')}`);
  process.exit(1);
}
const existing = existingQuestions();
if (args.includes('--dry-run')) {
  console.log(`${MODEL}: ${chosen.length} categories, ${chosen.length * 12} requests, up to ${chosen.length * PER_LEVEL * 3} questions. ${existing.length} already in the bank.`);
  process.exit(0);
}
if (!process.env.OPENAI_API_KEY) { console.error('Set OPENAI_API_KEY first.'); process.exit(1); }
for (const category of chosen) {
  const rows = (await makeCategory(category, existing)).map((q) => ({ ...q, id: crypto.randomUUID() }));
  if (!rows.length) { console.log(`${category}: nothing passed review`); continue; }
  const number = Math.max(...readdirSync(DIR).map((f) => parseInt(f, 10) || 0)) + 1;
  const file = `${String(number).padStart(4, '0')}_${category}.sql`;
  mkdirSync(DIR, { recursive: true });
  writeFileSync(new URL(file, DIR), toSql(rows));
  console.log(`${category}: ${LEVELS.map((l) => `${l}: ${rows.filter((r) => r.level === l).length}`).join(', ')} -> migrations/${file} (${tokens} tokens so far)`);
}
