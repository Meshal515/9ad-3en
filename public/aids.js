// The helps, shared by the page and the online referee. Each team takes three of them.
export const HELPS = 3;
export const AIDS = {
  double: { name: 'دبل', when: 'board', hint: 'استخدموها قبل اختيار السؤال: إذا جاوبتوا صح، تتضاعف نقاطه لكم.' },
  pit: { name: 'الحفرة', when: 'board', hint: 'استخدموها قبل اختيار السؤال: إذا جاوبتوا صح، تنخصم نقاطه من الفريق الثاني.' },
  block: { name: 'بلوك', when: 'board', hint: 'استخدموها قبل اختيار السؤال، وقولوا اسم لاعب من الفريق الثاني ما يجاوب عليه.' },
  roulette: { name: 'روليت', when: 'board', hint: 'دوّروا العجلة قبل اختيار السؤال، وحظكم: تنفعكم أو تنفع خصمكم.' },
  two: { name: 'إجابتين', when: 'question', hint: 'لكم جوابين، ويكفي واحد صح.' },
  call: { name: 'اتصال بصديق', when: 'question', hint: 'دقيقة كاملة تكلمون فيها أي أحد.' },
};
// What the wheel can land on, in order around it: points for the team that spun, and for the other team.
export const WHEEL = [
  { label: '+400', text: 'لكم 400 نقطة', us: 400, them: 0 },
  { label: '−200', text: 'راحت منكم 200 نقطة', us: -200, them: 0 },
  { label: 'خذ 200', text: 'تاخذون 200 نقطة من الفريق الثاني', us: 200, them: -200 },
  { label: 'ولا شي', text: 'ولا شي، حظ أوفر', us: 0, them: 0 },
  { label: '+200', text: 'لكم 200 نقطة', us: 200, them: 0 },
  { label: 'لهم 200', text: 'الفريق الثاني ياخذ 200 نقطة', us: 0, them: 200 },
];
// A spun wheel and a call cannot be taken back.
export const FINAL = new Set(['roulette', 'call']);
export const spins = (aids) => (aids ?? []).filter((a) => a[1] === 'roulette');
