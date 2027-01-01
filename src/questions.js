import { IMAGES, PICTURES } from './pictures.js';
import { AI_BANK } from './ai-bank.js';
import { HAND_BANK } from './hand-bank.js';

// One question per line: question | answer.
// 200: most people get it after a moment. 400: you need to like the subject.
// 600: only people deep into it know, but some always do. Never impossible.
const BANK = {
  trivia: {
  },
  geography: {
    200: `
وش أصغر قارة بالمساحة؟ | أستراليا (أوقيانوسيا)`,
  },
  flags: {
  },
  capitals: {
  },
  landmarks: {
  },
  cities: {
  },
  currencies: {
  },
  'arab-world': {
  },
  gulf: {
  },
  saudi: {
  },
  kuwait: {
  },
  history: {
    200: `
أي ملك فرعوني انلقى قبره شبه كامل سنة 1922؟ | توت عنخ آمون
أي خليفة عباسي ارتبط اسمه بحكايات ألف ليلة وليلة؟ | هارون الرشيد
أي سلطان عثماني فتح القسطنطينية سنة 1453؟ | محمد الفاتح
في أي سنة سقط جدار برلين؟ | 1989
أي حجر ساعد العلماء يفكون رموز الهيروغليفية؟ | حجر رشيد
أي معركة هزم فيها المماليك المغول سنة 1260؟ | عين جالوت`,
  },
  ancient: {
  },
  wars: {
  },
  figures: {
  },
  inventions: {
  },
  science: {
    200: `
وش أطول عظمة في جسم الإنسان؟ | عظمة الفخذ
كم عظمة في جسم الإنسان البالغ عادة؟ | 206
أي عضو في الجسم يفرز الأنسولين؟ | البنكرياس
كم قلب للأخطبوط؟ | 3 قلوب
كم دقيقة تقريبًا ياخذ ضوء الشمس عشان يوصلنا؟ | 8 دقائق`,
  },
  space: {
  },
  body: {
  },
  medicine: {
  },
  animals: {
  },
  birds: {
  },
  seas: {
  },
  cars: {
    200: `
نظام ABS وش يمنع؟ | انغلاق الكفرات وقت الفرملة القوية
أي سباق فورمولا 1 ينلعب في شوارع إمارة صغيرة على البحر؟ | موناكو
مين سجل براءة أول سيارة بمحرك بنزين سنة 1886؟ | كارل بنز`,
    400: `
وش اسم سباق الـ24 ساعة المشهور في فرنسا؟ | لومان`,
  },
  food: {
    200: `
أي نوع مكسرات أساسي في النوتيلا؟ | البندق
وش أشهر بهار ينحط في القهوة العربية؟ | الهيل
وش الفاكهة الأساسية في الغواكامولي؟ | الأفوكادو
الباييلا من أي دولة؟ | إسبانيا
وش أغلى بهار في العالم بالوزن؟ | الزعفران
الكيمتشي من أي مطبخ؟ | الكوري
الورقة الخضراء الغامقة اللي تلف السوشي، من وش؟ | طحالب البحر (نوري)`,
  },
  sweets: {
  },
  logos: {
  },
  brands: {
  },
  fashion: {
  },
  tech: {
  },
  apps: {
  },
  arabic: {
  },
  poetry: {
  },
  books: {
  },
  dialect: {
  },
  heritage: {
  },
  riddles: {
    200: `
كمّل المثل: «رجع بخفي...» | حنين
كمّل المثل: «اللي إيده بالماء مو مثل اللي...» | إيده بالنار`,
  },
  logic: {
  },
  math: {
  },
  order: {
    200: `
رتّب الخلفاء الراشدين: علي، عمر، أبو بكر، عثمان. | أبو بكر، عمر، عثمان، علي رضي الله عنهم
رتّب الاختراعات من الأقدم: الجوال، العجلة، التلفزيون، المطبعة. | العجلة، المطبعة، التلفزيون، الجوال
رتّب المحيطات من الأكبر: الهندي، الهادئ، المتجمد الشمالي، الأطلسي. | الهادئ، الأطلسي، الهندي، المتجمد الشمالي`,
  },
  islam: {
    200: `
وش أول مسجد بناه النبي ﷺ بعد الهجرة؟ | مسجد قباء
مين الصحابي اللي أشار بحفر الخندق؟ | سلمان الفارسي رضي الله عنه
مين الصحابي الملقب بأمين هذه الأمة؟ | أبو عبيدة بن الجراح رضي الله عنه`,
    400: `
مين الصحابي الوحيد المذكور باسمه في القرآن؟ | زيد بن حارثة رضي الله عنه`,
  },
  quran: {
  },
  'quran-words': {
  },
  seerah: {
  },
  prophets: {
  },
  companions: {
  },
  women: {
  },
  battles: {
  },
  hajj: {
  },
  ramadan: {
  },
  mosques: {
  },
  scholars: {
  },
  anime: {
    400: `
وش اسم بطل «سلام دانك» صاحب الشعر الأحمر؟ | هاناميتشي ساكوراغي
وش اسم سيف إيتشيغو في بليتش؟ | زانغتسو`,
  },
  naruto: {
  },
  onepiece: {
  },
  aot: {
  },
  dragonball: {
  },
  hunter: {
  },
  demonslayer: {
  },
  jujutsu: {
  },
  bleach: {
  },
  deathnote: {
  },
  conan: {
  },
  fma: {
  },
  mha: {
  },
  codegeass: {
  },
  characters: {
  },
  spacetoon: {
  },
  series: {
    200: `
في مسلسل Friends، وش اسم الكوفي اللي يجتمعون فيه؟ | سنترال بيرك
عصابة La Casa de Papel، أسماءهم الحركية على وش؟ | مدن`,
  },
  'breaking-bad': {
  },
  got: {
    200: `
مين مؤلف الروايات؟ | جورج آر. آر. مارتن
مين صار الملك في النهاية؟ | بران ستارك
وش اسم سيف آريا الصغير؟ | الإبرة (نيدل)`,
  },
  saul: {
  },
  friends: {
  },
  office: {
  },
  peaky: {
  },
  prison: {
  },
  stranger: {
  },
  casa: {
  },
  vikings: {
  },
  sherlock: {
  },
  dark: {
  },
  boys: {
  },
  twd: {
  },
  lost: {
  },
  house: {
  },
  suits: {
  },
  squid: {
  },
  narcos: {
  },
  dexter: {
  },
  himym: {
  },
  'b99': {
  },
  wednesday: {
  },
  from: {
  },
  'black-mirror': {
  },
  'arab-series': {
  },
  'gulf-series': {
    200: `
مسلسل كرتوني إماراتي عن أربع عجايز. وش اسمه؟ | فريج
مين بطل مسلسل «سيلفي»؟ | ناصر القصبي
مين مثل دور حسينوه في «درب الزلق»؟ | عبدالحسين عبدالرضا
«رقية وسبيكة» بطولة حياة الفهد ومين؟ | سعاد عبدالله`,
    400: `
مين مثل دور سعد أخو حسينوه في «درب الزلق»؟ | سعد الفرج
مين مثل قحطة في «درب الزلق»؟ | علي المفيدي`,
  },
  tash: {
  },
  syrian: {
  },
  egyptian: {
  },
  'bab-hara': {
  },
  kuwaiti: {
  },
  turkish: {
  },
  ertugrul: {
  },
  osman: {
  },
  hareem: {
  },
  wolves: {
  },
  ask: {
  },
  cukur: {
  },
  movies: {
    400: `
وش أول فيلم غير ناطق بالإنجليزية ياخذ أوسكار أفضل فيلم؟ | Parasite الكوري`,
  },
  heroes: {
    200: `
وش اللي يحوّل بروس بانر إلى هالك؟ | الغضب`,
  },
  cartoons: {
    200: `
وش اسم الروبوت الأبيض اللي يحبه وول-إي؟ | إيف
وش أول فيلم طويل كله رسوم كمبيوتر، سنة 1995؟ | توي ستوري`,
  },
  'arab-films': {
    400: `
مين مخرج «باب الحديد»؟ | يوسف شاهين`,
  },
  marvel: {
  },
  dc: {
  },
  potter: {
  },
  lotr: {
  },
  starwars: {
  },
  pixar: {
  },
  nolan: {
  },
  horror: {
  },
  'which-film': {
  },
  oscars: {
  },
  football: {
  },
  'gulf-football': {
    200: `
نادي العين بطل آسيا. من أي دولة؟ | الإمارات
«أسود الرافدين» لقب أي منتخب؟ | العراق
أي منتخب أخذ «خليجي 26» في الكويت؟ | البحرين`,
    400: `
أول منتخب عربي أخذ كأس آسيا، سنة 1980؟ | الكويت`,
  },
  worldcup: {
  },
  ucl: {
    200: `
وش الشكل اللي مكوّن كورة البطولة؟ | نجوم`,
  },
  spl: {
  },
  epl: {
  },
  laliga: {
  },
  seriea: {
  },
  madrid: {
  },
  barca: {
  },
  hilal: {
  },
  nassr: {
  },
  ittihad: {
  },
  ahli: {
  },
  stadiums: {
  },
  legends: {
  },
  sports: {
  },
  'f1': {
  },
  nba: {
  },
  wwe: {
  },
  fight: {
  },
  games: {
    200: `
بعد «فيفا 23»، وش صار اسم السلسلة؟ | EA Sports FC
وش اسم بطل Red Dead Redemption 2؟ | آرثر مورغان
مين البنت اللي يرافقها جويل في The Last of Us؟ | إيلي
سلسلة God of War بدت بأساطير أي حضارة؟ | اليونانية
مدينة Vice City في GTA مستوحاة من أي مدينة حقيقية؟ | ميامي`,
    400: `
مين المصمم الياباني اللي ابتكر ماريو وزيلدا؟ | شيغيرو مياموتو`,
  },
  'red-dead': {
  },
  cod: {
    200: `
مين الكابتن صاحب الشنب والقبعة؟ | برايس
خريطة صغيرة وفوضوية كلها حاويات. وش اسمها؟ | شيبمنت
خريطة Black Ops في موقع تجارب نووية، وش اسمها؟ | نيوكتاون`,
  },
  gta: {
    200: `
ليبرتي سيتي مستوحاة من أي مدينة؟ | نيويورك
مين بطل Vice City؟ | تومي فيرسيتي
مين بطل GTA IV؟ | نيكو بيليك`,
    400: `
أول جزء من السلسلة طلع بأي سنة؟ | 1997`,
  },
  minecraft: {
  },
  fortnite: {
  },
  gow: {
  },
  re: {
  },
  tlou: {
  },
  elden: {
  },
  ac: {
  },
  nintendo: {
  },
  'letters-ar': {
  },
  'letters-en': {
  },
  'letters-football': {
  },
  'letters-anime': {
  },
  'letters-screen': {
  },
  'letters-places': {
  },
  'letters-ar': {
    400: `
حرف الزاي: معدن سائل بحرارة الغرفة؟ | الزئبق
حرف الباء: أعمق بحيرة بالعالم؟ | بايكال
حرف النون: دولة علمها مو مستطيل ولا مربع؟ | نيبال`,
    600: `
حرف الزاي: ملكة حكمت تدمر وتحدت روما؟ | زنوبيا
حرف الحاء: صحابي لقبه غسيل الملائكة؟ | حنظلة رضي الله عنه
حرف الألف: مؤلف كتاب «القانون في الطب»؟ | ابن سينا`,
  },
  kuwaiti: {
    600: `
مين مثل دور قحطة في «درب الزلق»؟ | علي المفيدي
وش المصنع اللي حسينوه بغى يسويه في «درب الزلق»؟ | مصنع كبريت`,
  },
};

// Stable id from the text, so a group's history survives reordering the bank.
export function hash(text) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (const ch of text) {
    const c = ch.codePointAt(0);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  return ((a >>> 0).toString(36) + (b >>> 0).toString(36));
}

const WRITTEN = Object.entries(BANK).flatMap(([category, levels]) =>
  Object.entries(levels).flatMap(([level, text]) =>
    text.trim().split('\n').map((line) => {
      const [question, answer] = line.split(' | ').map((s) => s.trim());
      return { id: hash(`${category}:${question}`), category, level: Number(level), question, answer };
    }),
  ),
);
// Helping pictures: `image` sets the scene, `proof` confirms the answer once it is shown.
// A question written around its own picture keeps it.
const picture = (n) => n !== null && { url: IMAGES[n][0], page: IMAGES[n][1], credit: IMAGES[n][2] };
export const QUESTIONS = [...WRITTEN, ...HAND_BANK, ...AI_BANK].map((q) => {
  const [scene, proof] = PICTURES[q.id] ?? [null, null];
  return {
    ...q,
    ...(!q.image && scene !== null && { image: { ...picture(scene), helper: true } }),
    ...(proof !== null && { proof: picture(proof) }),
  };
});
