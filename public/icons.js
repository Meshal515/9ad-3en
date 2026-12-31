// Interface icons on a 48px grid.
const svg = (body) =>
  `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
export const UI = {
  crown: svg('<path fill="currentColor" stroke-width="3" d="M7 36 4 14l11 8 9-14 9 14 11-8-3 22z"/>'),
  share: svg('<path stroke-width="3.5" d="M24 30V6M15 14l9-9 9 9M10 24v16h28V24"/>'),
  check: svg('<path stroke-width="4" d="m9 25 10 10 20-22"/>'),
  pen: svg('<path stroke-width="3.5" d="M30 9l9 9-21 21-11 2 2-11zM25 14l9 9"/>'),
  two: svg('<path stroke-width="3.5" d="M18 6h20a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4h-2"/><path stroke-width="3.5" d="M10 16h18a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H18l-8 7v-7a4 4 0 0 1-4-4V20a4 4 0 0 1 4-4z"/>'),
  call: svg('<path stroke-width="3.5" d="M14 6l6 1 3 9-5 4c2 5 5 8 10 10l4-5 9 3 1 6c0 5-4 8-8 8C19 41 7 29 6 14c0-4 3-8 8-8z"/>'),
  block: svg('<circle stroke-width="3.5" cx="24" cy="24" r="18"/><path stroke-width="3.5" d="m11.5 11.5 25 25"/>'),
  pit: svg('<path stroke-width="3.5" d="M24 5v18M16 16l8 8 8-8"/><path stroke-width="3.5" d="M4 26h8c1 12 5 17 12 17s11-5 12-17h8"/>'),
  gear: svg('<circle stroke-width="4" cx="24" cy="24" r="12"/><circle stroke-width="3" cx="24" cy="24" r="4"/><path stroke-width="5" d="M24 5v6" transform="rotate(0 24 24)"/><path stroke-width="5" d="M24 5v6" transform="rotate(45 24 24)"/><path stroke-width="5" d="M24 5v6" transform="rotate(90 24 24)"/><path stroke-width="5" d="M24 5v6" transform="rotate(135 24 24)"/><path stroke-width="5" d="M24 5v6" transform="rotate(180 24 24)"/><path stroke-width="5" d="M24 5v6" transform="rotate(225 24 24)"/><path stroke-width="5" d="M24 5v6" transform="rotate(270 24 24)"/><path stroke-width="5" d="M24 5v6" transform="rotate(315 24 24)"/>'),
  minus: svg('<path stroke-width="4" d="M14 24h20"/><path class="plus" stroke-width="4" d="M24 14v20"/>'),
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
