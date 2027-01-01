// The helps, shared by the page and the online referee. Each team takes three of them.
export const HELPS = 3;
export const AIDS = {
  double: { name: 'دبل', when: 'board', hint: 'استخدموها قبل اختيار السؤال: إذا جاوبتوا صح، تتضاعف نقاطه لكم.' },
  pit: { name: 'الحفرة', when: 'board', hint: 'استخدموها قبل اختيار السؤال: إذا جاوبتوا صح، تنخصم نقاطه من الفريق الثاني.' },
  block: { name: 'بلوك', when: 'board', hint: 'استخدموها قبل اختيار السؤال، وقولوا اسم لاعب من الفريق الثاني ما يجاوب عليه.' },
  roulette: { name: 'روليت', when: 'board', hint: 'دوّروا العجلة قبل اختيار السؤال، وحظكم: ترفعكم أو تقلب عليكم.' },
  two: { name: 'إجابتين', when: 'question', hint: 'لكم جوابين، ويكفي واحد صح.' },
  call: { name: 'اتصال بصديق', when: 'question', hint: 'دقيقة كاملة تكلمون فيها أي أحد.' },
};
// What the wheel can land on, in order around it. Half of it helps and half of it hurts, side by side.
export const WHEEL = [
  { id: 'up', label: '+400', text: 'لكم 400 نقطة', good: true },
  { id: 'down', label: '−400', text: 'راحت منكم 400 نقطة' },
  { id: 'triple', label: '×3', text: 'السؤال الجاي ×3 لأي فريق', good: true },
  { id: 'give', label: 'لهم|400', text: 'الفريق الثاني ياخذ 400 نقطة' },
  { id: 'cut', label: 'نقّصهم|400', text: 'راحت 400 نقطة من الفريق الثاني', good: true },
  { id: 'swap', label: 'تبديل', text: 'تبدلت النقاط بين الفريقين' },
  { id: 'steal', label: 'خذ|200', text: 'تاخذون 200 نقطة من الفريق الثاني', good: true },
  { id: 'skip', label: 'سكيب', text: 'طار دوركم، والسؤال للفريق الثاني' },
];
// The points after a team's spin.
export function land([ours, theirs], id) {
  if (id === 'swap') return [theirs, ours];
  const [us, them] = { up: [400, 0], down: [-400, 0], give: [0, 400], cut: [0, -400], steal: [200, -200] }[id] ?? [0, 0];
  return [ours + us, theirs + them];
}
// A right answer is worth this many times its points.
export const times = (aids, team) => (spins(aids).some((a) => a[2] === 'triple') ? 3 : (aids ?? []).some((a) => a[0] === team && a[1] === 'double') ? 2 : 1);
// Undo gives the turn back but keeps its spin, so nobody can undo to spin again.
export const respun = (last, live) => [...spins(last), ...spins(live).filter((a) => a[2] !== 'skip')];
// A spun wheel and a call cannot be taken back.
export const FINAL = new Set(['roulette', 'call']);
// Leaving a question opened by mistake gives its helps back, apart from a call already made.
export const unused = (aids) => (aids ?? []).filter((a) => AIDS[a[1]].when === 'board' || FINAL.has(a[1]));
export const spins = (aids) => (aids ?? []).filter((a) => a[1] === 'roulette');
