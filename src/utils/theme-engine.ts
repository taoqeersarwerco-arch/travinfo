// Kinetic Alpine Atlas client engine:
// - Radial View Transition wave expanding from exact clicked pill
// - Floating mode switch toast notification
// - GPU scroll-progress rail
// - Pointer-tracking radial spotlight border on .spot-card
// - IntersectionObserver staggered reveals & animated count-up stats
// - Interactive homepage Tool Deck tab switcher

export type TravelTheme = 'trekking' | 'ski' | 'city';

const VALID_THEMES: TravelTheme[] = ['trekking', 'ski', 'city'];
const STORAGE_KEY = 'travinfo-travel-theme';

const THEME_LABELS: Record<TravelTheme, string> = {
  trekking: 'Trekking Edition · Canopy Pine & Ochre',
  ski: 'Ski & Snow Edition · Alpine Sapphire',
  city: 'City Trips Edition · Limestone & Vermilion',
};

let toastTimer: number | undefined;

function showThemeToast(theme: TravelTheme) {
  const el = document.getElementById('theme-toast');
  const txt = document.getElementById('theme-toast-text');
  if (!el || !txt) return;
  txt.textContent = THEME_LABELS[theme];
  el.classList.add('is-shown');
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('is-shown'), 1900);
}

function syncDom(theme: TravelTheme) {
  document.documentElement.setAttribute('data-theme', theme);
  document.querySelectorAll<HTMLButtonElement>('[data-theme-btn]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.themeBtn === theme));
  });
  document.querySelectorAll<HTMLElement>('[data-hero-layer]').forEach((layer) => {
    layer.classList.toggle('is-active', layer.dataset.heroLayer === theme);
  });
}

export function applyTheme(theme: TravelTheme, originEl?: HTMLElement | null) {
  const current = document.documentElement.getAttribute('data-theme') as TravelTheme | null;
  if (current === theme) return;

  const prefersReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const docAny = document as Document & { startViewTransition?: (cb: () => void) => void };

  if (originEl) {
    const rect = originEl.getBoundingClientRect();
    document.documentElement.style.setProperty('--theme-x', `${Math.round(rect.left + rect.width / 2)}px`);
    document.documentElement.style.setProperty('--theme-y', `${Math.round(rect.top + rect.height / 2)}px`);
  }

  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {}

  if (!prefersReduce && typeof docAny.startViewTransition === 'function') {
    docAny.startViewTransition(() => {
      syncDom(theme);
      window.dispatchEvent(new CustomEvent('travinfo:themechange', { detail: { theme } }));
    });
  } else {
    syncDom(theme);
    window.dispatchEvent(new CustomEvent('travinfo:themechange', { detail: { theme } }));
  }

  showThemeToast(theme);
}

function animateCounter(el: HTMLElement) {
  const target = Number(el.dataset.countTarget || '0');
  if (!Number.isFinite(target) || target <= 0) return;
  const suffix = el.dataset.countSuffix || '';
  const start = performance.now();
  const duration = 680;
  const tick = (now: number) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = `${Math.round(target * eased)}${suffix}`;
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

export function initThemeEngine() {
  let initial: TravelTheme = 'ski';
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as TravelTheme | null;
    if (saved && VALID_THEMES.includes(saved)) initial = saved;
  } catch {}
  syncDom(initial);

  // Global delegated click handler for all theme switchers
  document.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-theme-btn]');
    if (btn?.dataset.themeBtn && VALID_THEMES.includes(btn.dataset.themeBtn as TravelTheme)) {
      applyTheme(btn.dataset.themeBtn as TravelTheme, btn);
    }

    // Homepage interactive Tool Deck tabs
    const tab = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-deck-tab]');
    if (tab) {
      const idx = Number(tab.dataset.deckIndex || '0');
      const key = tab.dataset.deckTab;
      const thumb = document.getElementById('deck-tab-thumb');
      if (thumb) thumb.style.transform = `translateX(${idx * 100}%)`;
      document.querySelectorAll<HTMLButtonElement>('[data-deck-tab]').forEach((t) => {
        const active = t.dataset.deckTab === key;
        t.setAttribute('aria-selected', String(active));
        t.classList.toggle('text-pine', active);
        t.classList.toggle('font-semibold', active);
        t.classList.toggle('text-muted-ink', !active);
      });
      document.querySelectorAll<HTMLElement>('[data-deck-panel]').forEach((p) => {
        p.classList.toggle('is-active', p.dataset.deckPanel === key);
      });
    }
  });

  // Fine-pointer radial spotlight tracking on cards
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.addEventListener('pointermove', (e) => {
      const card = (e.target as HTMLElement | null)?.closest<HTMLElement>('.spot-card');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    }, { passive: true });
  }

  // GPU scroll-progress rail (throttled to rAF, passive listener)
  const rail = document.getElementById('scroll-rail');
  if (rail) {
    let ticking = false;
    const updateRail = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      rail.style.transform = `scaleX(${ratio.toFixed(4)})`;
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateRail);
      }
    }, { passive: true });
    updateRail();
  }

  // Staggered viewport reveals + altitude bars + counters
  const reveals = document.querySelectorAll<HTMLElement>('.reveal');
  const counters = document.querySelectorAll<HTMLElement>('[data-count-target]');
  const prefersReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReduce || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('is-in'));
    counters.forEach((el) => {
      el.textContent = `${el.dataset.countTarget || '0'}${el.dataset.countSuffix || ''}`;
    });
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          el.classList.add('is-in');
          if (el.dataset.countTarget) animateCounter(el);
          io.unobserve(el);
        }
      },
      { threshold: 0.14, rootMargin: '0px 0px -24px 0px' }
    );
    reveals.forEach((el) => io.observe(el));
    counters.forEach((el) => io.observe(el));
  }
}
