// One set, one grid: 48px, 2.5px round strokes, a single solid detail per icon.
const svg = (body) =>
  `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const solid = 'fill="currentColor" stroke="none"';

export const ICONS = {
  football: svg(`<circle cx="24" cy="24" r="18"/><path fill="currentColor" d="m24 17 6.7 4.8-2.6 7.9h-8.2l-2.6-7.9z"/><path d="M24 17V9.5M30.7 21.8l7-2.6M28.1 29.7l4.5 6.2M19.9 29.7l-4.5 6.2M17.3 21.8l-7-2.6"/>`),
  'gulf-football': svg(`<path d="M15 7h18v13a9 9 0 0 1-18 0zM15 11H8v3a7 7 0 0 0 7.5 7M33 11h7v3a7 7 0 0 1-7.5 7M24 29v7M16 41h16M19 41c0-3 2-5 5-5s5 2 5 5"/><path ${solid} d="m24 11.5 1.7 3.5 3.8.5-2.8 2.7.7 3.8-3.4-1.8-3.4 1.8.7-3.8-2.8-2.7 3.8-.5z"/>`),
  geography: svg(`<path d="M24 42S10 30.5 10 19.5a14 14 0 0 1 28 0C38 30.5 24 42 24 42z"/><circle ${solid} cx="24" cy="19.5" r="5"/>`),
  history: svg(`<path d="M13 6h22M13 42h22M16 6v7c0 5 8 7 8 11s-8 6-8 11v7M32 6v7c0 5-8 7-8 11s8 6 8 11v7"/><path ${solid} d="M18.5 40c0-4 3-6 5.5-7.5 2.5 1.5 5.5 3.5 5.5 7.5z"/>`),
  islam: svg(`<path d="M9 41V27h30v14zM13 27c0-7 7-8 11-14 4 6 11 7 11 14M24 13V7"/><path ${solid} d="M19.5 41v-4.5a4.5 4.5 0 0 1 9 0V41z"/>`),
  science: svg(`<path d="M18 6h12M20 6v12L9.5 36.5A3.7 3.7 0 0 0 12.7 42h22.6a3.7 3.7 0 0 0 3.2-5.5L28 18V6"/><path ${solid} d="M17 29h14l5 8.7a1.3 1.3 0 0 1-1.1 1.9H13.1a1.3 1.3 0 0 1-1.1-1.9z"/>`),
  screen: svg(`<path d="M7 20h34v18a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3zM7 20l-1.5-6.5L38 6l1.5 6.5zM15 11.3l4.5 5.7M25.5 8.9 30 14.6"/><path ${solid} d="M20.5 25.5v10l8.5-5z"/>`),
  anime: svg(`<path d="M6 25c4-9 10-13 18-13s14 4 18 13M10 31c4 4 8 6 14 6s10-2 14-6M9 18l-4-3M15 13l-3-5M33 13l3-5M39 18l4-3"/><ellipse ${solid} cx="24" cy="24.5" rx="6" ry="8"/>`),
  games: svg(`<path d="M15 14h18a10 10 0 0 1 9.7 8l1.8 8.5a5.5 5.5 0 0 1-9.7 4.5L32 31H16l-2.8 4a5.5 5.5 0 0 1-9.7-4.5L5.3 22A10 10 0 0 1 15 14zM16 19v7M12.5 22.5h7"/><circle ${solid} cx="30" cy="25" r="2.3"/><circle ${solid} cx="35" cy="20.5" r="2.3"/>`),
  food: svg(`<path d="M6 34h36M10 34a14 14 0 0 1 28 0M9 40h30"/><circle ${solid} cx="24" cy="16" r="3"/><path d="M16.5 30a8 8 0 0 1 5-5"/>`),
  cars: svg(`<path d="M9 34H5.5V25l4.5-2 5-9h16l7 9 4.5 2v9H39M19 34h10M10 23h28M24 14v9"/><circle fill="currentColor" cx="14" cy="34" r="4"/><circle fill="currentColor" cx="34" cy="34" r="4"/>`),
  riddles: svg(`<path d="M8 8h32a3 3 0 0 1 3 3v22a3 3 0 0 1-3 3H26l-9 7v-7H8a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3zM19 18a5 5 0 1 1 7.5 4.3c-1.6.9-2.5 1.9-2.5 3.7"/><circle ${solid} cx="24" cy="30.5" r="1.9"/>`),
};
export const UI = {
  pause: svg('<path stroke-width="4" d="M18 12v24M30 12v24"/>'),
  play: svg('<path fill="currentColor" d="M17 11v26l20-13z"/>'),
  undo: svg('<path stroke-width="3" d="M31 13l8 8-8 8M39 21H19a9 9 0 0 0 0 18h6"/>'),
  close: svg('<path stroke-width="3" d="m13 13 22 22M35 13 13 35"/>'),
};
// Letterforms from Alexandria Bold (SIL OFL), in font units with y flipped.
const letter = (box, d) =>
  `<svg class="glyph" viewBox="${box}" fill="currentColor" aria-hidden="true"><path transform="scale(1 -1)" d="${d}"/></svg>`;
export const LETTERS = [
  letter('40 -590 1484 821', 'M880 0Q784 0 730 61Q677 122 671 233L785 242Q788 217 796 203Q805 189 825 183Q845 178 880 178H1524V0ZM1370 0V253Q1370 308 1351 344Q1331 380 1295 399Q1260 417 1212 417Q1170 417 1128 401Q1086 386 1049 358Q1012 329 984 288Q955 248 939 196Q923 145 923 85H793Q793 130 801 183Q809 237 829 294Q848 351 879 404Q910 456 956 498Q1002 540 1063 565Q1125 589 1204 589Q1286 589 1346 562Q1407 535 1446 488Q1485 441 1504 381Q1524 320 1524 253V0ZM407 -231Q315 -231 246 -199Q178 -167 132 -110Q86 -54 63 21Q40 96 40 183Q40 222 45 260Q50 299 59 336L207 308Q200 276 197 245Q194 214 194 183Q194 108 216 55Q239 2 287 -26Q334 -53 407 -53Q480 -53 530 -26Q580 2 606 55Q632 108 632 186V464H785V186Q785 97 761 22Q736 -54 688 -110Q639 -167 569 -199Q498 -231 407 -231Z'),
  letter('40 -533 552 919', 'M363 -385Q290 -385 230 -365Q171 -346 128 -310Q85 -274 63 -225Q40 -176 40 -117Q40 -62 62 -9Q84 43 129 85Q173 127 239 153Q306 178 394 178V0Q332 0 287 -17Q242 -33 218 -59Q194 -84 194 -111Q194 -136 214 -158Q235 -180 274 -193Q313 -207 367 -207Q393 -207 421 -203Q450 -200 478 -193Q506 -187 532 -178L591 -328Q542 -356 483 -371Q424 -385 363 -385ZM394 0V178H576V0ZM387 47Q302 47 231 71Q160 95 118 146Q77 197 77 277Q77 341 102 389Q127 437 170 469Q213 501 269 517Q325 533 385 533Q433 533 483 522Q532 511 573 490L506 341Q479 348 446 351Q413 355 386 355Q308 355 269 328Q230 300 230 259Q230 235 245 216Q259 198 294 188Q329 178 387 178Z'),
];
