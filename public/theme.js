// Runs before the page paints, so the chosen look never flashes.
(() => {
  const key = 'sad-ain-look', dark = matchMedia('(prefers-color-scheme: dark)');
  let look = { mode: 'auto', palette: 'classic' };
  try { look = { ...look, ...JSON.parse(localStorage.getItem(key)) }; } catch { /* use the default */ }
  const apply = () => {
    const root = document.documentElement;
    root.dataset.mode = look.mode === 'auto' ? (dark.matches ? 'dark' : 'light') : look.mode;
    root.dataset.palette = look.palette;
    document.querySelector('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--ground').trim() || '#f3f5fb';
  };
  window.look = {
    get: () => ({ ...look }),
    set(change) {
      look = { ...look, ...change };
      try { localStorage.setItem(key, JSON.stringify(look)); } catch { /* private mode */ }
      apply();
    },
  };
  dark.addEventListener('change', apply);
  apply();
})();
