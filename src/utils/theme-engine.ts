// Interruptible, GPU-friendly multi-theme engine (no full-screen wipes).
// Uses crisp 220ms sliding thumb + 240ms coordinated cross-fade + 320ms lens-focus hero swap.

export type TravelTheme = 'trekking' | 'ski' | 'city';

const VALID_THEMES: TravelTheme[] = ['trekking', 'ski', 'city'];
const STORAGE_KEY = 'travinfo-travel-theme';

function syncDom(theme: TravelTheme) {
  document.documentElement.setAttribute('data-theme', theme);

  document.querySelectorAll<HTMLButtonElement>('[data-theme-btn]').forEach((btn) => {
    const active = btn.dataset.themeBtn === theme;
    btn.setAttribute('aria-pressed', String(active));
  });

  document.querySelectorAll<HTMLElement>('[data-hero-layer]').forEach((layer) => {
    layer.classList.toggle('is-active', layer.dataset.heroLayer === theme);
  });
}

function triggerHairlineSweep() {
  const line = document.getElementById('header-accent-line');
  if (!line) return;
  const prefersReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduce) return;
  line.classList.remove('is-sweeping');
  void line.offsetWidth; // restart hairline pulse cleanly
  line.classList.add('is-sweeping');
}

export function applyTheme(theme: TravelTheme) {
  const current = document.documentElement.getAttribute('data-theme') as TravelTheme | null;
  if (current === theme) return;

  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {}

  syncDom(theme);
  triggerHairlineSweep();
}

export function initThemeEngine() {
  let initial: TravelTheme = 'ski';
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as TravelTheme | null;
    if (saved && VALID_THEMES.includes(saved)) initial = saved;
  } catch {}

  syncDom(initial);

  document.addEventListener('click', (e) => {
    const target = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-theme-btn]');
    if (!target) return;
    const next = target.dataset.themeBtn as TravelTheme | undefined;
    if (next && VALID_THEMES.includes(next)) {
      applyTheme(next);
    }
  });
}
