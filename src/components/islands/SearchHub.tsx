import { useEffect, useMemo, useRef, useState } from 'preact/hooks';

export type SearchType =
  | 'all'
  | 'destination'
  | 'guide'
  | 'course'
  | 'compare'
  | 'tool'
  | 'advisory'
  | 'policy';

interface ManifestItem {
  title: string;
  url: string;
  type: Exclude<SearchType, 'all'>;
  badge: string;
  description: string;
  image?: string;
  reading?: string;
  updated?: string;
  keywords: string[];
  featured?: boolean;
}

interface SearchManifest {
  generatedAt: string;
  counts: {
    total: number;
    guides: number;
    destinations: number;
    advisories: number;
  };
  synonyms: Record<string, string[]>;
  items: ManifestItem[];
}

interface SubResult {
  title: string;
  url: string;
  excerpt?: string;
}

interface DisplayResult {
  url: string;
  title: string;
  type: Exclude<SearchType, 'all'>;
  badge: string;
  excerpt: string;
  hasMarks: boolean;
  image?: string;
  reading?: string;
  updated?: string;
  subResults: SubResult[];
  source: 'pagefind' | 'synonym' | 'index';
  score: number;
}

interface PagefindSubResult {
  title?: string;
  url?: string;
  excerpt?: string;
}

interface PagefindResultData {
  url: string;
  excerpt?: string;
  meta?: {
    title?: string;
    description?: string;
    image?: string;
    reading?: string;
    updated?: string;
  };
  filters?: {
    type?: string[];
  };
  sub_results?: PagefindSubResult[];
}

interface PagefindSearchResponse {
  results: Array<{
    id: string;
    score?: number;
    data: () => Promise<PagefindResultData>;
  }>;
}

interface PagefindApi {
  init?: () => Promise<void>;
  options?: (opts: Record<string, unknown>) => Promise<void>;
  search: (query: string) => Promise<PagefindSearchResponse>;
}

const RECENT_KEY = 'travinfo-recent-searches-v1';

const TRENDING_QUERIES = [
  'Gulmarg Gondola',
  'IISM courses',
  '6-day cost',
  'Zero cotton',
  'Auli vs Gulmarg',
  'Best snow month',
  'Summit Run',
];

const QUICK_TOOLS = [
  {
    title: 'Cost Calculator',
    desc: 'Itemized 3–10 day INR estimate with cab splits.',
    href: '/tools/ski-cost-calculator/',
    badge: 'Budget',
    dark: true,
  },
  {
    title: 'Packing Checklist',
    desc: 'Month-tuned 3-layer list with WhatsApp export.',
    href: '/tools/packing-checklist/',
    badge: 'Saved Locally',
    dark: false,
  },
  {
    title: 'Summit Run',
    desc: '4-gate ski hub racing mini-game matcher.',
    href: '/tools/resort-finder/',
    badge: 'Mini-Game',
    dark: false,
  },
  {
    title: 'Compare Matrix',
    desc: 'Rank 4 hubs on fit, snow, and real trade-offs.',
    href: '/compare/',
    badge: 'Matrix',
    dark: false,
  },
];

const CATEGORY_TABS: Array<{ key: SearchType; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'destination', label: 'Destinations' },
  { key: 'guide', label: 'Guides' },
  { key: 'course', label: 'Courses' },
  { key: 'compare', label: 'Compare' },
  { key: 'tool', label: 'Tools' },
  { key: 'advisory', label: 'Advisories' },
  { key: 'policy', label: 'Desk & Policy' },
];

const BADGE_CLASSES: Record<Exclude<SearchType, 'all'>, string> = {
  destination: 'bg-cobalt-soft text-cobalt',
  guide: 'bg-glacier text-pine',
  course: 'bg-moss-soft text-moss',
  compare: 'bg-amber-soft text-amber',
  tool: 'bg-moss-soft text-moss',
  advisory: 'bg-amber-soft text-amber',
  policy: 'bg-glacier text-slate-ink',
};

function normalizeUrl(url: string): string {
  const [path, hash] = url.split('#');
  const cleanPath = path.endsWith('/') ? path : `${path}/`;
  return hash ? `${cleanPath}#${hash}` : cleanPath;
}

function normalizePath(url: string): string {
  const path = url.split('#')[0].split('?')[0];
  return path.endsWith('/') ? path : `${path}/`;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&rsquo;/g, '’')
    .replace(/&lsquo;/g, '‘')
    .replace(/&rdquo;/g, '”')
    .replace(/&ldquo;/g, '“')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–');
}

/**
 * Safely render Pagefind excerpts with <mark> highlights only — zero dangerouslySetInnerHTML.
 */
function ExcerptText({ text }: { text: string }) {
  // Strip every tag except <mark> and </mark>
  const stripped = text.replace(/<(?!\/?mark\b)[^>]*>/gi, '');
  const parts = stripped.split(/(<mark\b[^>]*>[\s\S]*?<\/mark>)/gi);

  return (
    <>
      {parts.map((part, idx) => {
        const markMatch = part.match(/^<mark\b[^>]*>([\s\S]*?)<\/mark>$/i);
        if (markMatch) {
          return (
            <mark
              key={idx}
              class="rounded bg-[color-mix(in_srgb,var(--t-gold)_38%,transparent)] px-1 py-0.5 font-semibold text-pine"
            >
              {decodeHtmlEntities(markMatch[1])}
            </mark>
          );
        }
        return <span key={idx}>{decodeHtmlEntities(part)}</span>;
      })}
    </>
  );
}

function mapType(raw?: string): Exclude<SearchType, 'all'> {
  if (raw === 'destination') return 'destination';
  if (raw === 'course') return 'course';
  if (raw === 'compare') return 'compare';
  if (raw === 'tool') return 'tool';
  if (raw === 'advisory') return 'advisory';
  if (raw === 'policy') return 'policy';
  return 'guide';
}

function getBadgeForType(type: Exclude<SearchType, 'all'>): string {
  switch (type) {
    case 'destination':
      return 'Destination';
    case 'course':
      return 'Course';
    case 'compare':
      return 'Compare';
    case 'tool':
      return 'Tool';
    case 'advisory':
      return 'Advisory';
    case 'policy':
      return 'Policy';
    default:
      return 'Guide';
  }
}

function expandTokens(rawQuery: string, synonyms: Record<string, string[]>): { base: string[]; expanded: string[] } {
  const base = rawQuery
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  const expanded = new Set<string>(base);
  for (const token of base) {
    const direct = synonyms[token];
    if (direct) direct.forEach((s) => expanded.add(s.toLowerCase()));
    for (const [k, vals] of Object.entries(synonyms)) {
      if (k.startsWith(token) || (token.length >= 4 && vals.some((v) => v.toLowerCase() === token))) {
        expanded.add(k.toLowerCase());
        vals.forEach((v) => expanded.add(v.toLowerCase()));
      }
    }
  }
  return { base, expanded: Array.from(expanded) };
}

function scoreManifestItem(item: ManifestItem, rawQuery: string, base: string[], expanded: string[]): number {
  if (!rawQuery.trim()) return 0;
  const q = rawQuery.toLowerCase().trim();
  const title = item.title.toLowerCase();
  const desc = item.description.toLowerCase();
  const kw = item.keywords.join(' ').toLowerCase();

  let score = 0;
  if (title.includes(q)) score += 60;
  if (title.startsWith(q)) score += 25;
  if (kw.includes(q)) score += 45;
  if (desc.includes(q)) score += 20;

  for (const t of base) {
    if (title.includes(t)) score += 24;
    if (kw.includes(t)) score += 20;
    if (desc.includes(t)) score += 8;
    if (item.url.toLowerCase().includes(t)) score += 12;
  }

  // Synonym lift (weaker than exact match so exact hits always rank above)
  for (const syn of expanded) {
    if (base.includes(syn)) continue;
    if (title.includes(syn)) score += 9;
    else if (kw.includes(syn)) score += 7;
    else if (desc.includes(syn)) score += 3;
  }

  if (score > 0 && item.featured) score += 4;
  return score;
}

function highlightPlainMatch(text: string, tokens: string[]): string {
  if (tokens.length === 0) return text;
  const escaped = tokens
    .filter((t) => t.length >= 2)
    .sort((a, b) => b.length - a.length)
    .slice(0, 6)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (escaped.length === 0) return text;
  const re = new RegExp(`(${escaped.join('|')})`, 'gi');
  return text.replace(re, '<mark>$1</mark>');
}

function loadRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string').slice(0, 6) : [];
  } catch {
    return [];
  }
}

function saveRecent(query: string): string[] {
  const clean = query.trim();
  if (clean.length < 2) return loadRecent();
  const next = [clean, ...loadRecent().filter((q) => q.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export default function SearchHub({ initialItems }: { initialItems: ManifestItem[] }) {
  const [query, setQuery] = useState('');
  const [activeType, setActiveType] = useState<SearchType>('all');
  const [manifest, setManifest] = useState<SearchManifest | null>(null);
  const [pagefindReady, setPagefindReady] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const [results, setResults] = useState<DisplayResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [recent, setRecent] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const pagefindRef = useRef<PagefindApi | null>(null);
  const seqRef = useRef(0);

  const catalogItems = manifest?.items ?? initialItems;
  const synonyms = manifest?.synonyms ?? {};

  const catalogByPath = useMemo(() => {
    const map = new Map<string, ManifestItem>();
    for (const item of catalogItems) {
      const p = normalizePath(item.url);
      // Prefer the canonical page entry over hash anchors when mapping Pagefind URLs
      if (!item.url.includes('#') || !map.has(p)) {
        map.set(p, item);
      }
    }
    return map;
  }, [catalogItems]);

  // Hydrate URL query, recent searches, manifest JSON, and Pagefind WASM
  useEffect(() => {
    setRecent(loadRecent());
    try {
      const params = new URLSearchParams(window.location.search);
      const q = params.get('q');
      const t = params.get('type') as SearchType | null;
      if (q) setQuery(q);
      if (t && CATEGORY_TABS.some((tab) => tab.key === t)) setActiveType(t);
    } catch {
      // ignore
    }

    let cancelled = false;

    fetch('/search-index.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SearchManifest | null) => {
        if (!cancelled && data && Array.isArray(data.items)) {
          setManifest(data);
        }
      })
      .catch(() => {
        // fallback stays on initialItems prop
      });

    (async () => {
      try {
        // Runtime import bypasses Vite bundler resolution for static /pagefind/pagefind.js
        const pfImport = new Function('return import("/pagefind/pagefind.js")') as () => Promise<PagefindApi>;
        const pf = await pfImport();
        if (pf.init) await pf.init();
        if (!cancelled) {
          pagefindRef.current = pf;
          setPagefindReady('ready');
        }
      } catch {
        if (!cancelled) {
          setPagefindReady('fallback');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Global `/` keyboard shortcut on the search page
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inField = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (e.key === '/' && !inField && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // Sync URL query params cleanly without polluting history stack
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (query.trim()) url.searchParams.set('q', query.trim());
      else url.searchParams.delete('q');
      if (activeType !== 'all') url.searchParams.set('type', activeType);
      else url.searchParams.delete('type');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    } catch {
      // ignore
    }
  }, [query, activeType]);

  // Run hybrid Pagefind + synonym search on query change (debounced lightly)
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setSearching(false);
      setActiveIndex(-1);
      return;
    }

    const runId = ++seqRef.current;
    setSearching(true);

    const timer = window.setTimeout(async () => {
      const { base, expanded } = expandTokens(trimmed, synonyms);
      const merged = new Map<string, DisplayResult>();

      // 1. Query Pagefind full-text WASM index when loaded
      if (pagefindRef.current) {
        try {
          const res = await pagefindRef.current.search(trimmed);
          const slice = res.results.slice(0, 18);
          const hydrated = await Promise.all(slice.map((r) => r.data().catch(() => null)));

          for (let i = 0; i < hydrated.length; i++) {
            const data = hydrated[i];
            if (!data || !data.url) continue;
            const normUrl = normalizeUrl(data.url);
            const pathKey = normalizePath(data.url);
            const cat = catalogByPath.get(pathKey);
            const rawFilter = data.filters?.type?.[0];
            const type = cat?.type ?? mapType(rawFilter);
            const title = cat?.title ?? data.meta?.title ?? 'Travinfo Page';
            const excerptRaw = data.excerpt || data.meta?.description || cat?.description || '';
            const subResults: SubResult[] = (data.sub_results ?? [])
              .filter((sr) => sr.url && sr.title && normalizeUrl(sr.url) !== normUrl)
              .slice(0, 3)
              .map((sr) => ({
                title: sr.title!,
                url: normalizeUrl(sr.url!),
                excerpt: sr.excerpt,
              }));

            merged.set(normUrl, {
              url: normUrl,
              title,
              type,
              badge: cat?.badge ?? getBadgeForType(type),
              excerpt: excerptRaw,
              hasMarks: /<mark\b/i.test(excerptRaw),
              image: cat?.image ?? data.meta?.image,
              reading: cat?.reading ?? data.meta?.reading,
              updated: cat?.updated ?? data.meta?.updated,
              subResults,
              source: 'pagefind',
              score: 100 - i * 2 + (slice[i]?.score ? Math.min(20, slice[i].score! * 10) : 0),
            });
          }
        } catch {
          // continue with manifest synonym results
        }
      }

      // 2. Merge high-confidence manifest + synonym matches (covers tools, aliases, hubs & fallback)
      const manifestScored = catalogItems
        .map((item) => ({ item, score: scoreManifestItem(item, trimmed, base, expanded) }))
        .filter((x) => x.score >= 10)
        .sort((a, b) => b.score - a.score)
        .slice(0, 14);

      for (const { item, score } of manifestScored) {
        const normUrl = normalizeUrl(item.url);
        const existing = merged.get(normUrl);
        if (existing) {
          existing.score += Math.min(35, Math.round(score * 0.45));
        } else {
          merged.set(normUrl, {
            url: normUrl,
            title: item.title,
            type: item.type,
            badge: item.badge,
            excerpt: highlightPlainMatch(item.description, expanded),
            hasMarks: true,
            image: item.image,
            reading: item.reading,
            updated: item.updated,
            subResults: [],
            source: pagefindRef.current ? 'synonym' : 'index',
            score: Math.min(95, score),
          });
        }
      }

      if (seqRef.current !== runId) return;

      const sorted = Array.from(merged.values()).sort((a, b) => b.score - a.score);
      setResults(sorted);
      setSearching(false);
      setActiveIndex(sorted.length > 0 ? 0 : -1);
    }, 90);

    return () => window.clearTimeout(timer);
  }, [query, pagefindReady, catalogItems, catalogByPath, synonyms]);

  // Live instant autocomplete suggestions from manifest
  const suggestions = useMemo(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return [];
    const { base, expanded } = expandTokens(trimmed, synonyms);
    return catalogItems
      .map((item) => ({ item, score: scoreManifestItem(item, trimmed, base, expanded) }))
      .filter((x) => x.score >= 10)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((x) => x.item);
  }, [query, catalogItems, synonyms]);

  // Per-category counts for current query
  const categoryCounts = useMemo(() => {
    const counts: Record<SearchType, number> = {
      all: results.length,
      destination: 0,
      guide: 0,
      course: 0,
      compare: 0,
      tool: 0,
      advisory: 0,
      policy: 0,
    };
    for (const r of results) counts[r.type]++;
    return counts;
  }, [results]);

  const visibleResults = useMemo(
    () => (activeType === 'all' ? results : results.filter((r) => r.type === activeType)),
    [results, activeType]
  );

  // If filter changes and current index is out of bounds, clamp cleanly
  useEffect(() => {
    if (visibleResults.length === 0) setActiveIndex(-1);
    else if (activeIndex >= visibleResults.length) setActiveIndex(0);
  }, [visibleResults.length, activeIndex]);

  const topDestinations = useMemo(
    () => catalogItems.filter((i) => i.type === 'destination' && i.url.includes('#')).slice(0, 4),
    [catalogItems]
  );

  const featuredManuals = useMemo(
    () =>
      catalogItems
        .filter((i) => (i.type === 'guide' || i.type === 'course' || i.type === 'compare') && !i.url.endsWith('/guides/') && i.url !== '/compare/')
        .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)))
        .slice(0, 4),
    [catalogItems]
  );

  const applyQuery = (q: string) => {
    setQuery(q);
    setActiveType('all');
    setShowSuggestions(false);
    setRecent(saveRecent(q));
    inputRef.current?.focus();
  };

  const clearRecent = () => {
    setRecent([]);
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch {
      // ignore
    }
  };

  const handleInputKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      if (showSuggestions) {
        setShowSuggestions(false);
      } else if (query) {
        setQuery('');
        setActiveType('all');
      } else {
        inputRef.current?.blur();
      }
      return;
    }

    if (e.key === 'ArrowDown' && visibleResults.length > 0) {
      e.preventDefault();
      setShowSuggestions(false);
      setActiveIndex((prev) => (prev + 1) % visibleResults.length);
      return;
    }

    if (e.key === 'ArrowUp' && visibleResults.length > 0) {
      e.preventDefault();
      setShowSuggestions(false);
      setActiveIndex((prev) => (prev <= 0 ? visibleResults.length - 1 : prev - 1));
      return;
    }

    if (e.key === 'Enter' && query.trim()) {
      setRecent(saveRecent(query));
      setShowSuggestions(false);
      if (activeIndex >= 0 && visibleResults[activeIndex]) {
        window.location.href = visibleResults[activeIndex].url;
      }
    }
  };

  const indexedCount = manifest?.counts.total ?? initialItems.length;

  return (
    <div class="space-y-8 sm:space-y-10">
      {/* Double-Bezel .topo-dark Command Bar Hero */}
      <div class="rounded-[28px] border border-mist/80 bg-paper/70 p-2 shadow-card backdrop-blur-xl">
        <div class="topo-dark relative rounded-[22px] p-5 text-white ring-1 ring-inset ring-white/12 sm:p-7">
          <div class="relative">
            <label for="travinfo-search-input" class="sr-only">
              Search guides, destinations, courses, tools, and advisories
            </label>

            <div class="flex items-center gap-3 rounded-[18px] border border-white/16 bg-white/10 px-4 py-3 backdrop-blur-md transition-all focus-within:border-[var(--t-gold)]/70 focus-within:bg-white/14 sm:px-5 sm:py-3.5">
              <svg
                class="h-5 w-5 shrink-0 text-[var(--t-gold)]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2"
                aria-hidden="true"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>

              <input
                ref={inputRef}
                id="travinfo-search-input"
                type="search"
                value={query}
                autoComplete="off"
                spellcheck={false}
                placeholder="Search Gulmarg Gondola, IISM fees, zero cotton, budget…"
                onInput={(e) => {
                  const val = (e.currentTarget as HTMLInputElement).value;
                  setQuery(val);
                  setShowSuggestions(true);
                }}
                onFocus={() => {
                  if (query.trim().length >= 2) setShowSuggestions(true);
                }}
                onBlur={() => {
                  window.setTimeout(() => setShowSuggestions(false), 160);
                }}
                onKeyDown={handleInputKeyDown}
                class="w-full min-w-0 bg-transparent text-base font-medium text-white placeholder:text-white/50 focus:outline-none sm:text-lg [&::-webkit-search-cancel-button]:hidden"
              />

              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setActiveType('all');
                    setShowSuggestions(false);
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search query"
                  class="press-tactile inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/14 text-white/85 transition-colors hover:bg-white/24 hover:text-white"
                >
                  <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              ) : (
                <kbd class="hidden shrink-0 items-center gap-1 rounded-lg border border-white/18 bg-white/[0.08] px-2.5 py-1 font-data text-[11px] font-semibold text-white/70 sm:inline-flex">
                  ⌘K
                </kbd>
              )}
            </div>

            {/* Instant Synonym-Aware Suggestions Popover */}
            {showSuggestions && suggestions.length > 0 && (
              <div class="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-[18px] border border-mist bg-paper p-1.5 text-pine shadow-float">
                <p class="px-3 py-1.5 font-data text-[10px] font-bold uppercase tracking-wider text-muted-ink">
                  Instant Jump
                </p>
                {suggestions.map((item) => (
                  <a
                    key={item.url}
                    href={item.url}
                    onClick={() => setRecent(saveRecent(query))}
                    class="flex items-center justify-between gap-3 rounded-[12px] px-3 py-2 text-sm transition-colors hover:bg-glacier"
                  >
                    <span class="min-w-0 truncate font-semibold text-pine">{item.title}</span>
                    <span class={`shrink-0 rounded-full px-2 py-0.5 font-data text-[10px] font-bold uppercase ${BADGE_CLASSES[item.type]}`}>
                      {item.badge}
                    </span>
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Trending Queries + Engine Status Row */}
          <div class="mt-4 flex flex-col gap-3 sm:mt-5 lg:flex-row lg:items-center lg:justify-between">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="mr-1 font-data text-[10px] font-semibold uppercase tracking-wider text-white/50">
                Try:
              </span>
              {TRENDING_QUERIES.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => applyQuery(chip)}
                  class="press-tactile cursor-pointer rounded-full border border-white/14 bg-white/[0.08] px-3 py-1 text-xs font-medium text-white/85 transition-colors hover:border-[var(--t-gold)]/55 hover:bg-white/16 hover:text-white"
                >
                  {chip}
                </button>
              ))}
            </div>

            <p class="inline-flex shrink-0 items-center gap-2 font-data text-[11px] text-white/65">
              <span
                class={`inline-block h-1.5 w-1.5 rounded-full ${
                  pagefindReady === 'ready'
                    ? 'bg-emerald-400'
                    : pagefindReady === 'loading'
                    ? 'bg-amber-300'
                    : 'bg-sky-300'
                }`}
                aria-hidden="true"
              />
              {pagefindReady === 'ready'
                ? `Full-text index ready · ${indexedCount} entries`
                : pagefindReady === 'loading'
                ? 'Loading full-text index…'
                : `Instant synonym index · ${indexedCount} entries`}
            </p>
          </div>
        </div>
      </div>

      {/* ACTIVE SEARCH RESULTS VIEW */}
      {query.trim() ? (
        <div class="space-y-6">
          {/* Category Filter Tray + Keyboard Hint */}
          <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label="Filter search results by content type"
              class="tool-tray inline-flex flex-wrap items-center gap-1 rounded-full p-1.5 w-fit"
            >
              {CATEGORY_TABS.filter((tab) => tab.key === 'all' || categoryCounts[tab.key] > 0).map((tab) => {
                const isActive = activeType === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveType(tab.key)}
                    class={`press-tactile cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                      isActive ? 'tool-tray-active' : 'text-muted-ink hover:text-pine'
                    }`}
                  >
                    {tab.label}
                    <span class="ml-1 font-data opacity-65">{categoryCounts[tab.key]}</span>
                  </button>
                );
              })}
            </div>

            <p class="font-data text-xs text-muted-ink" aria-live="polite">
              {searching
                ? 'Searching…'
                : `${visibleResults.length} ${visibleResults.length === 1 ? 'result' : 'results'} for “${query.trim()}” · ↑↓ Enter`}
            </p>
          </div>

          {/* Results List */}
          {visibleResults.length > 0 ? (
            <div class="space-y-3.5" role="list">
              {visibleResults.map((res, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <article
                    key={res.url}
                    role="listitem"
                    onMouseEnter={() => setActiveIndex(idx)}
                    class={`rounded-[24px] border p-1.5 transition-all duration-200 ${
                      isSelected
                        ? 'border-cobalt/55 bg-paper shadow-card ring-2 ring-cobalt/15'
                        : 'border-mist/85 bg-paper/70 hover:border-mist hover:bg-paper'
                    }`}
                  >
                    <div class="flex flex-col gap-4 rounded-[18px] bg-paper p-4 sm:flex-row sm:items-start sm:p-5">
                      {res.image && (
                        <a
                          href={res.url}
                          onClick={() => setRecent(saveRecent(query))}
                          class="hidden w-32 shrink-0 overflow-hidden rounded-[14px] border border-mist/70 bg-glacier sm:block lg:w-36"
                        >
                          <img
                            src={res.image}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            class="aspect-[16/10] w-full object-cover"
                          />
                        </a>
                      )}

                      <div class="min-w-0 flex-1 space-y-2">
                        <div class="flex flex-wrap items-center gap-2">
                          <span class={`rounded-full px-2.5 py-0.5 font-data text-[10px] font-bold uppercase tracking-wide ${BADGE_CLASSES[res.type]}`}>
                            {res.badge}
                          </span>
                          {res.source === 'synonym' && (
                            <span class="rounded-full border border-mist bg-glacier px-2 py-0.5 font-data text-[10px] font-semibold text-muted-ink">
                              Related match
                            </span>
                          )}
                          {res.reading && (
                            <span class="font-data text-[11px] text-muted-ink">{res.reading}</span>
                          )}
                          {res.updated && (
                            <span class="font-data text-[11px] text-muted-ink">· {res.updated}</span>
                          )}
                        </div>

                        <h2 class="font-display text-lg font-bold leading-snug text-pine sm:text-xl">
                          <a
                            href={res.url}
                            onClick={() => setRecent(saveRecent(query))}
                            class="transition-colors hover:text-cobalt"
                          >
                            {res.title}
                          </a>
                        </h2>

                        {res.excerpt && (
                          <p class="text-sm leading-relaxed text-slate-ink">
                            <ExcerptText text={res.excerpt} />
                          </p>
                        )}

                        {res.subResults.length > 0 && (
                          <div class="mt-2.5 flex flex-wrap gap-2 border-t border-mist/60 pt-2.5">
                            {res.subResults.map((sub) => (
                              <a
                                key={sub.url}
                                href={sub.url}
                                onClick={() => setRecent(saveRecent(query))}
                                class="inline-flex items-center gap-1 rounded-full border border-mist bg-glacier/80 px-3 py-1 text-xs font-medium text-slate-ink transition-colors hover:border-cobalt/40 hover:bg-cobalt-soft hover:text-cobalt"
                              >
                                <span aria-hidden="true">§</span>
                                <span class="max-w-[260px] truncate">{sub.title}</span>
                              </a>
                            ))}
                          </div>
                        )}
                      </div>

                      <a
                        href={res.url}
                        aria-label={`Open ${res.title}`}
                        onClick={() => setRecent(saveRecent(query))}
                        class="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-mist bg-glacier text-pine transition-all hover:border-cobalt hover:bg-cobalt hover:text-white sm:inline-flex"
                      >
                        <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M7 17L17 7M9 7h8v8" />
                        </svg>
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : !searching ? (
            /* Zero-Results Recovery Card */
            <div class="rounded-[28px] border border-mist/80 bg-paper/70 p-2 shadow-card backdrop-blur-xl">
              <div class="rounded-[22px] bg-paper p-7 text-center sm:p-10">
                <p class="font-display text-2xl font-bold text-pine">
                  No exact matches for “{query.trim()}”
                </p>
                <p class="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-ink">
                  Try broader terms like <strong>Gulmarg</strong>, <strong>IISM</strong>, <strong>cost</strong>, <strong>layering</strong>, or <strong>snowfall</strong> — or jump straight to a tool below.
                </p>
                <div class="mt-5 flex flex-wrap justify-center gap-2">
                  {TRENDING_QUERIES.slice(0, 5).map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => applyQuery(chip)}
                      class="press-tactile cursor-pointer rounded-full border border-mist bg-glacier px-3.5 py-1.5 text-xs font-semibold text-pine hover:border-cobalt hover:text-cobalt"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
                <div class="mt-6 flex flex-wrap justify-center gap-3 border-t border-mist/70 pt-6">
                  <a href="/tools/resort-finder/" class="btn-glow press-tactile inline-flex min-h-[40px] items-center rounded-full px-5 text-xs font-bold">
                    Play Summit Run Matcher →
                  </a>
                  <a href="/guides/" class="press-tactile inline-flex min-h-[40px] items-center rounded-full border border-mist bg-paper px-5 text-xs font-semibold text-pine hover:border-cobalt">
                    Browse All Manuals
                  </a>
                  <a href="/contact/" class="press-tactile inline-flex min-h-[40px] items-center rounded-full border border-mist bg-paper px-5 text-xs font-semibold text-pine hover:border-cobalt">
                    Ask Field Desk
                  </a>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        /* INITIAL EMPTY / DISCOVERY STATE */
        <div class="space-y-10">
          {/* Recent Searches (only shown when present in localStorage) */}
          {recent.length > 0 && (
            <section class="space-y-3">
              <div class="flex items-center justify-between gap-3">
                <h2 class="font-display text-lg font-bold text-pine">Recent Searches</h2>
                <button
                  type="button"
                  onClick={clearRecent}
                  class="cursor-pointer font-data text-xs font-semibold text-muted-ink hover:text-crimson"
                >
                  Clear history
                </button>
              </div>
              <div class="flex flex-wrap gap-2">
                {recent.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => applyQuery(term)}
                    class="press-tactile inline-flex cursor-pointer items-center gap-2 rounded-full border border-mist bg-paper px-3.5 py-1.5 text-xs font-semibold text-pine transition-colors hover:border-cobalt hover:text-cobalt"
                  >
                    <svg class="h-3.5 w-3.5 text-muted-ink" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {term}
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* 4 Quick Tool Launchers (Balanced 2x2 / 4-col grid, zero orphan cells) */}
          <section class="space-y-4">
            <h2 class="font-display text-xl font-bold text-pine">Jump Into a Planning Tool</h2>
            <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {QUICK_TOOLS.map((tool) => (
                <a
                  key={tool.href}
                  href={tool.href}
                  class={`group flex h-full flex-col justify-between rounded-[24px] border p-1.5 transition-all duration-300 ${
                    tool.dark
                      ? 'border-mist/80 bg-paper/70 shadow-card'
                      : 'border-mist/85 bg-paper/70 hover:shadow-card'
                  }`}
                >
                  <div
                    class={`flex h-full flex-col justify-between rounded-[18px] p-5 ${
                      tool.dark ? 'topo-dark text-white ring-1 ring-inset ring-white/12' : 'bg-paper text-pine'
                    }`}
                  >
                    <div>
                      <span
                        class={`pill-chip inline-block ${
                          tool.dark
                            ? 'border border-white/18 bg-white/10 text-[var(--t-gold)]'
                            : 'bg-moss-soft text-moss'
                        }`}
                      >
                        {tool.badge}
                      </span>
                      <h3 class="mt-3 font-display text-lg font-bold leading-snug">{tool.title}</h3>
                      <p class={`mt-1.5 text-xs leading-relaxed ${tool.dark ? 'text-white/72' : 'text-slate-ink'}`}>
                        {tool.desc}
                      </p>
                    </div>
                    <span
                      class={`mt-5 inline-flex items-center gap-1.5 text-xs font-bold transition-transform group-hover:translate-x-0.5 ${
                        tool.dark ? 'text-[var(--t-gold)]' : 'text-cobalt'
                      }`}
                    >
                      Open tool <span aria-hidden="true">→</span>
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </section>

          {/* 4 Ski Hubs + 4 Top Field Manuals Split (Zero orphan cells) */}
          <div class="grid gap-8 lg:grid-cols-12">
            <section class="space-y-4 lg:col-span-6">
              <div class="flex items-end justify-between gap-3">
                <h2 class="font-display text-xl font-bold text-pine">4 Ski Hubs</h2>
                <a href="/destinations/" class="text-xs font-semibold text-cobalt hover:underline">
                  Compare all →
                </a>
              </div>
              <div class="stage-rail-tray divide-y divide-mist/60 rounded-[22px] p-1.5">
                {topDestinations.map((hub) => (
                  <a
                    key={hub.url}
                    href={hub.url}
                    class="group flex items-center gap-3.5 rounded-[16px] p-2.5 transition-colors hover:bg-paper"
                  >
                    {hub.image && (
                      <img
                        src={hub.image}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        class="h-12 w-16 shrink-0 rounded-[10px] border border-mist/60 object-cover"
                      />
                    )}
                    <div class="min-w-0 flex-1">
                      <p class="truncate font-display text-sm font-bold text-pine group-hover:text-cobalt">
                        {hub.title}
                      </p>
                      <p class="truncate text-xs text-muted-ink">{hub.description}</p>
                    </div>
                    <span class="shrink-0 text-sm text-muted-ink transition-transform group-hover:translate-x-0.5 group-hover:text-cobalt">
                      →
                    </span>
                  </a>
                ))}
              </div>
            </section>

            <section class="space-y-4 lg:col-span-6">
              <div class="flex items-end justify-between gap-3">
                <h2 class="font-display text-xl font-bold text-pine">Most-Read Manuals</h2>
                <a href="/guides/" class="text-xs font-semibold text-cobalt hover:underline">
                  All manuals →
                </a>
              </div>
              <div class="stage-rail-tray divide-y divide-mist/60 rounded-[22px] p-1.5">
                {featuredManuals.map((manual) => (
                  <a
                    key={manual.url}
                    href={manual.url}
                    class="group flex items-center gap-3.5 rounded-[16px] p-2.5 transition-colors hover:bg-paper"
                  >
                    {manual.image && (
                      <img
                        src={manual.image}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        class="h-12 w-16 shrink-0 rounded-[10px] border border-mist/60 object-cover"
                      />
                    )}
                    <div class="min-w-0 flex-1">
                      <p class="truncate font-display text-sm font-bold text-pine group-hover:text-cobalt">
                        {manual.title}
                      </p>
                      <p class="truncate font-data text-[11px] text-muted-ink">
                        {manual.badge}
                        {manual.reading ? ` · ${manual.reading}` : ''}
                      </p>
                    </div>
                    <span class="shrink-0 text-sm text-muted-ink transition-transform group-hover:translate-x-0.5 group-hover:text-cobalt">
                      →
                    </span>
                  </a>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
