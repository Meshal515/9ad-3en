// Interface icons on a 48px grid.
const svg = (body) =>
  `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
export const UI = {
  crown: svg('<path fill="currentColor" stroke-width="3" d="M7 36 4 14l11 8 9-14 9 14 11-8-3 22z"/>'),
  share: svg('<path stroke-width="3.5" d="M24 30V6M15 14l9-9 9 9M10 24v16h28V24"/>'),
  check: svg('<path stroke-width="4" d="m9 25 10 10 20-22"/>'),
  pen: svg('<path stroke-width="3.5" d="M30 9l9 9-21 21-11 2 2-11zM25 14l9 9"/>'),
  double: svg('<path stroke-width="4" d="m6 18 13 14M19 18 6 32"/><path stroke-width="4" d="M28 19c0-9 14-9 14 0 0 6-8 9-14 15h15"/>'),
  roulette: svg('<circle stroke-width="3.5" cx="24" cy="26" r="17"/><path stroke-width="3" d="M24 9v34M9 18l30 17M39 18 9 35"/><path fill="currentColor" d="M20 2h8l-4 7z"/>'),
  two: svg('<path stroke-width="3.5" d="M18 6h20a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4h-2"/><path stroke-width="3.5" d="M10 16h18a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H18l-8 7v-7a4 4 0 0 1-4-4V20a4 4 0 0 1 4-4z"/>'),
  call: svg('<path stroke-width="3.5" d="M14 6l6 1 3 9-5 4c2 5 5 8 10 10l4-5 9 3 1 6c0 5-4 8-8 8C19 41 7 29 6 14c0-4 3-8 8-8z"/>'),
  block: svg('<circle stroke-width="3.5" cx="24" cy="24" r="18"/><path stroke-width="3.5" d="m11.5 11.5 25 25"/>'),
  pit: svg('<path stroke-width="3.5" d="M24 5v18M16 16l8 8 8-8"/><path stroke-width="3.5" d="M4 26h8c1 12 5 17 12 17s11-5 12-17h8"/>'),
  gear: svg('<circle stroke-width="4" cx="24" cy="24" r="12"/><circle stroke-width="3" cx="24" cy="24" r="4"/><path stroke-width="5" d="M24 5v6" transform="rotate(0 24 24)"/><path stroke-width="5" d="M24 5v6" transform="rotate(45 24 24)"/><path stroke-width="5" d="M24 5v6" transform="rotate(90 24 24)"/><path stroke-width="5" d="M24 5v6" transform="rotate(135 24 24)"/><path stroke-width="5" d="M24 5v6" transform="rotate(180 24 24)"/><path stroke-width="5" d="M24 5v6" transform="rotate(225 24 24)"/><path stroke-width="5" d="M24 5v6" transform="rotate(270 24 24)"/><path stroke-width="5" d="M24 5v6" transform="rotate(315 24 24)"/>'),
  minus: svg('<path stroke-width="4" d="M14 24h20"/><path class="plus" stroke-width="4" d="M24 14v20"/>'),
  pause: svg('<path stroke-width="4" d="M18 12v24M30 12v24"/>'),
  play: svg('<path fill="currentColor" d="M17 11v26l20-13z"/>'),
  undo: svg('<path stroke-width="3" d="M31 13l8 8-8 8M39 21H19a9 9 0 0 0 0 18h6"/>'),
  tv: svg('<rect stroke-width="3.5" x="5" y="9" width="38" height="25" rx="4"/><path stroke-width="3.5" d="M16 41h16"/>'),
  phones: svg('<rect stroke-width="3.5" x="6" y="6" width="16" height="28" rx="4"/><rect stroke-width="3.5" x="26" y="14" width="16" height="28" rx="4"/>'),
  close: svg('<path stroke-width="3" d="m13 13 22 22M35 13 13 35"/>'),
};
// Each team's mark: its number, in the game's own typeface.
export const MARKS = ['1', '2'].map((n) =>
  `<svg class="glyph" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true"><text x="24" y="40" text-anchor="middle" font-size="46" font-weight="800">${n}</text></svg>`);
// The name inside a speech bubble, because the answer is on the tip of the tongue.
export const LOGO = `<svg class="logo" viewBox="0 0 320 250" role="img" aria-label="طرف لساني"><path class="bubble" d="M52 6h216a44 44 0 0 1 44 44v116a44 44 0 0 1-44 44h-92c-10 18-30 31-58 34 12-9 18-20 19-34H52a44 44 0 0 1-44-44V50A44 44 0 0 1 52 6z"/><g class="words" text-anchor="middle" font-weight="800"><text x="160" y="84" font-size="68">طرف</text><text x="160" y="162" font-size="68">لساني</text></g></svg>`;
