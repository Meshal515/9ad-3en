export const SECTIONS = [
  { id: 'general', name: 'عام', categories: [
    { id: 'geography', name: 'جغرافيا' },
    { id: 'history', name: 'تاريخ' },
    { id: 'islam', name: 'إسلاميات' },
    { id: 'science', name: 'علوم' },
    { id: 'food', name: 'أكلات' },
    { id: 'cars', name: 'سيارات' },
    { id: 'riddles', name: 'أمثال وألغاز' },
    { id: 'order', name: 'ترتيب' },
  ] },
  { id: 'anime', name: 'أنمي', categories: [
    { id: 'anime', name: 'أنمي عام' },
    { id: 'naruto', name: 'ناروتو' },
    { id: 'onepiece', name: 'ون بيس' },
    { id: 'aot', name: 'هجوم العمالقة' },
  ] },
  { id: 'series', name: 'مسلسلات', categories: [
    { id: 'series', name: 'مسلسلات أجنبية' },
    { id: 'breaking-bad', name: 'Breaking Bad' },
    { id: 'got', name: 'Game of Thrones' },
    { id: 'gulf-series', name: 'مسلسلات خليجية' },
  ] },
  { id: 'movies', name: 'أفلام', categories: [
    { id: 'movies', name: 'أفلام أجنبية' },
    { id: 'heroes', name: 'أبطال خارقين' },
    { id: 'cartoons', name: 'أفلام كرتون' },
    { id: 'arab-films', name: 'أفلام عربية' },
  ] },
  { id: 'football', name: 'كرة قدم', categories: [
    { id: 'football', name: 'كورة عالمية' },
    { id: 'gulf-football', name: 'كورة خليجية' },
    { id: 'worldcup', name: 'كأس العالم' },
    { id: 'ucl', name: 'أبطال أوروبا' },
  ] },
  { id: 'games', name: 'ألعاب فيديو', categories: [
    { id: 'games', name: 'ألعاب عام' },
    { id: 'red-dead', name: 'Red Dead' },
    { id: 'cod', name: 'Call of Duty' },
    { id: 'gta', name: 'GTA' },
  ] },
];
export const CATEGORIES = SECTIONS.flatMap((s) => s.categories);
export const LEVELS = [200, 400, 600];
export const PICK = 6;
