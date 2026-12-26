// Client-side multi-theme switcher with GPU radial View Transition wipe,
// hero mood cross-fade sync, localStorage persistence, and reduced-motion guard.

export type TravelTheme = 'trekking' | 'ski' | 'city';

const VALID_THEMES: TravelTheme[] = ['trekking', 'ski', 'city'];
const STORAGE_KEY = 'travinfo-travel-theme';

function syncDom(theme: TravelTheme) {
  document.documentElement.setAttribute('data-theme', theme);

  // Sync pressed state across all switchers on page (header + hero + mobile)
  document.querySelectorAll<HTMLButtonElement>('[data-theme-btn]').forEach((btn) => {
    const active = btn.dataset.themeBtn === theme;
    btn.setAttribute('aria-pressed', String(active));
  });

  // Sync stacked hero background photos smoothly
  document.querySelectorAll<HTMLElement>('[data-hero-layer]').forEach((layer) => {
    layer.classList.toggle('is-active', layer.dataset.heroLayer === theme);
  });

  // Sync subtle mode indicator copy if present
  const labelMap: Record<TravelTheme, string> = {
    trekking: 'Forest & Trail Edition',
    ski: 'Alpine Snow Edition',
    city: 'Heritage & Short Trips Edition',
  };
  document.querySelectorAll<HTMLElement>('[data-theme-label]').forEach((el) => {
    el.textContent = labelMap[theme];
  });
}

export function applyTheme(theme: TravelTheme, originEl?: HTMLElement | null) {
  const current = document.documentElement.getAttribute('data-theme') as TravelTheme | null;
  if (current === theme) return;

  const prefersReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const docAny = document as Document & { startViewTransition?: (cb: () => void) => void };

  // Compute radial wipe origin from exact clicked switcher button
  if (originEl) {
    const rect = originEl.getBoundingClientRect();
    const x = Math.round(rect.left + rect.width / 2);
    const y = Math.round(rect.top + rect.height / 2);
    document.documentElement.style.setProperty('--theme-x', `${x}px`);
    document.documentElement.style.setProperty('--theme-y', `${y}px`);
  }

  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {}

  if (!prefersReduce && typeof docAny.startViewTransition === 'function') {
    docAny.startViewTransition(() => {
      syncDom(theme);
    });
  } else {
    syncDom(theme);
  }
}

export function initThemeEngine() {
  let initial: TravelTheme = 'trekking';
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
      applyTheme(next, target);
    }
  });

  // Lightweight IntersectionObserver scroll reveals (unobserve after firing)
  const items = document.querySelectorAll<HTMLElement>('.reveal-item');
  if (items.length > 0 && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.14, rootMargin: '0px 0px -36px 0px' }
    );
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add('is-visible'));
  }
}
