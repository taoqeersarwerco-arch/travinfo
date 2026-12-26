import { useEffect, useMemo, useState } from 'preact/hooks';
import packingData from '@/data/packing-items.json';

const STORAGE_KEY = 'travinfo-ski-packing-v1';

type MonthKey = 'dec' | 'jan' | 'feb' | 'mar';

const RING_R = 25;
const RING_C = 2 * Math.PI * RING_R;

export default function PackingChecklist() {
  const [month, setMonth] = useState<MonthKey>('jan');
  const [hideRentable, setHideRentable] = useState(false);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setChecked(JSON.parse(saved));
    } catch {}
  }, []);

  const toggle = (id: string) => {
    setChecked((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const resetAll = () => {
    setChecked({});
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  };

  const filtered = useMemo(() => {
    return packingData
      .map((group) => ({
        ...group,
        items: group.items.filter(
          (i) => i.months.includes(month) && (!hideRentable || !i.rentable)
        ),
      }))
      .filter((g) => g.items.length > 0);
  }, [month, hideRentable]);

  const totalCount = filtered.reduce((acc, g) => acc + g.items.length, 0);
  const doneCount = filtered.reduce(
    (acc, g) => acc + g.items.filter((i) => checked[i.id]).length,
    0
  );
  const rentableCount = filtered.reduce(
    (acc, g) => acc + g.items.filter((i) => i.rentable).length,
    0
  );
  const carryOnlyCount = totalCount - rentableCount;
  const remainingCount = totalCount - doneCount;
  const pct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;
  const dashOffset = RING_C - (pct / 100) * RING_C;

  const statusLine =
    totalCount === 0
      ? 'No items match this filter'
      : doneCount === 0
      ? 'Tap any item to tick it off — auto-saved locally'
      : doneCount === totalCount
      ? 'All packed — ready for the slopes'
      : `${remainingCount} item${remainingCount === 1 ? '' : 's'} left before zipping your bag`;

  const copyText = async () => {
    const lines = [
      `Travinfo Ski Packing List (${month.toUpperCase()}${hideRentable ? ' · Carry Only' : ''}) — ${doneCount}/${totalCount} packed`,
    ];
    for (const g of filtered) {
      lines.push(`\n${g.category}:`);
      for (const i of g.items) {
        lines.push(`${checked[i.id] ? '[x]' : '[ ]'} ${i.label} (${i.qty})`);
      }
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div class="rounded-[28px] border border-mist/80 bg-paper/70 p-2 shadow-card backdrop-blur-xl sm:p-2.5">
      <div class="rounded-[22px] bg-paper p-5 sm:p-7">
        {/* Top Header + Pill Action Bar */}
        <div class="mb-6 flex flex-col gap-4 border-b border-mist/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p class="font-data text-[11px] font-semibold uppercase tracking-[0.08em] text-cobalt">
              Interactive Checklist
            </p>
            <h3 class="mt-0.5 font-display text-2xl font-bold text-pine sm:text-3xl">
              Smart Ski Layering &amp; Packing List
            </h3>
            <p class="mt-1 text-sm text-muted-ink">
              Auto-saved in your browser — print or copy straight to WhatsApp.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2 no-print">
            <button
              type="button"
              onClick={copyText}
              class="btn-glow group inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full py-1 pl-4 pr-1.5 text-xs font-semibold active:scale-[0.97]"
            >
              <span>{copied ? 'Copied!' : 'Copy for WhatsApp'}</span>
              <span class="flex h-7 w-7 items-center justify-center rounded-full bg-white/18 text-[11px] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-[1px]" aria-hidden="true">
                {copied ? '✓' : '↗'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              class="press-tactile min-h-[42px] cursor-pointer rounded-full border border-mist bg-snow px-4 text-xs font-semibold text-pine hover:border-ridge hover:bg-glacier"
            >
              Print
            </button>
            {doneCount > 0 && (
              <button
                type="button"
                onClick={resetAll}
                class="press-tactile min-h-[42px] cursor-pointer rounded-full px-3 text-xs font-semibold text-muted-ink hover:text-crimson"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Modern Month Pill Tray + Tactile Toggle Switch */}
        <div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between no-print">
          <div class="tool-tray inline-flex w-fit items-center gap-1 rounded-full p-1" role="group" aria-label="Travel month">
            {(['dec', 'jan', 'feb', 'mar'] as MonthKey[]).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={month === m}
                onClick={() => setMonth(m)}
                class={`press-tactile min-h-[36px] cursor-pointer rounded-full px-4 text-xs font-semibold uppercase transition-all ${
                  month === m ? 'tool-tray-active' : 'text-muted-ink hover:text-pine'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={hideRentable}
            onClick={() => setHideRentable((v) => !v)}
            class="press-tactile inline-flex w-fit cursor-pointer items-center gap-3 rounded-full border border-mist/85 bg-snow/80 py-1.5 pl-4 pr-2 text-xs font-semibold text-pine transition-colors hover:border-ridge"
          >
            <span>Hide locally rentable gear</span>
            <span
              class={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ${
                hideRentable ? 'bg-cobalt' : 'bg-mist'
              }`}
              aria-hidden="true"
            >
              <span
                class={`inline-block h-4.5 w-4.5 rounded-full bg-paper shadow-sm transition-transform duration-200 ${
                  hideRentable ? 'translate-x-[22px]' : 'translate-x-[3px]'
                }`}
              />
            </span>
          </button>
        </div>

        {/* Modern Circular Progress Dashboard Strip */}
        <div class="topo-dark mb-6 rounded-[22px] p-5 text-white ring-1 ring-inset ring-white/12 sm:p-6">
          <div class="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div class="flex items-center gap-4">
              <div class="relative h-16 w-16 shrink-0">
                <svg class="h-16 w-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
                  <circle
                    cx="32"
                    cy="32"
                    r={RING_R}
                    fill="none"
                    stroke="rgba(255,255,255,0.14)"
                    stroke-width="5"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r={RING_R}
                    fill="none"
                    stroke-width="5"
                    stroke-linecap="round"
                    style={{
                      stroke: 'var(--t-gold)',
                      strokeDasharray: RING_C,
                      strokeDashoffset: dashOffset,
                      transition: 'stroke-dashoffset 420ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  />
                </svg>
                <span class="absolute inset-0 flex items-center justify-center font-data text-xs font-bold text-white">
                  {pct}%
                </span>
              </div>

              <div>
                <p class="font-display text-xl font-bold leading-tight text-white sm:text-2xl font-data">
                  {doneCount} <span class="text-white/45">/</span> {totalCount}{' '}
                  <span class="font-sans text-base font-medium text-white/75">packed</span>
                </p>
                <p class="mt-1 text-xs text-white/65">{statusLine}</p>
              </div>
            </div>

            <div class="grid grid-cols-3 divide-x divide-white/12 rounded-2xl border border-white/12 bg-white/[0.05] px-2 py-3 text-center backdrop-blur-md">
              <div class="px-3 sm:px-4">
                <p class="font-data text-lg font-bold text-white leading-none">{carryOnlyCount}</p>
                <p class="mt-1 text-[10px] font-medium uppercase tracking-[0.06em] text-white/55">Carry</p>
              </div>
              <div class="px-3 sm:px-4">
                <p class="font-data text-lg font-bold text-gold leading-none">{rentableCount}</p>
                <p class="mt-1 text-[10px] font-medium uppercase tracking-[0.06em] text-white/55">Rentable</p>
              </div>
              <div class="px-3 sm:px-4">
                <p class="font-data text-lg font-bold text-white leading-none">{remainingCount}</p>
                <p class="mt-1 text-[10px] font-medium uppercase tracking-[0.06em] text-white/55">Left</p>
              </div>
            </div>
          </div>
        </div>

        {/* Balanced Category Cards (5th group spans full width cleanly — zero orphan!) */}
        <div class="grid gap-4 md:grid-cols-2">
          {filtered.map((group) => {
            const gDone = group.items.filter((i) => checked[i.id]).length;
            const gTotal = group.items.length;
            const gPct = gTotal ? Math.round((gDone / gTotal) * 100) : 0;
            const isComplete = gTotal > 0 && gDone === gTotal;
            const isWide = group.id === 'extras' && filtered.length % 2 === 1;

            return (
              <div
                key={group.id}
                class={`flex flex-col rounded-[22px] border border-mist/80 bg-snow/60 p-4 sm:p-5 ${
                  isWide ? 'md:col-span-2' : ''
                }`}
              >
                <div class="mb-3 flex items-center justify-between gap-3">
                  <h4 class="font-display text-base font-bold text-pine">{group.category}</h4>
                  <span
                    class={`shrink-0 rounded-full px-2.5 py-0.5 font-data text-[10px] font-bold transition-colors ${
                      isComplete
                        ? 'bg-moss-soft text-moss'
                        : 'bg-paper text-muted-ink ring-1 ring-mist/80'
                    }`}
                  >
                    {isComplete ? '✓ Done' : `${gDone}/${gTotal}`}
                  </span>
                </div>

                {/* Hairline per-category progress */}
                <div class="mb-3.5 h-1 w-full overflow-hidden rounded-full bg-mist/60">
                  <div
                    class="h-full rounded-full bg-cobalt transition-all duration-300"
                    style={{ width: `${gPct}%` }}
                  />
                </div>

                <ul class={`space-y-1.5 ${isWide ? 'md:grid md:grid-cols-2 md:gap-2 md:space-y-0' : ''}`}>
                  {group.items.map((item) => {
                    const isDone = Boolean(checked[item.id]);
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={isDone}
                          onClick={() => toggle(item.id)}
                          class={`group flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-3 py-2.5 text-left transition-all duration-200 ${
                            isDone
                              ? 'bg-cobalt-soft/45 ring-1 ring-inset ring-cobalt/15'
                              : 'bg-paper/85 ring-1 ring-inset ring-mist/60 hover:bg-paper hover:ring-ridge'
                          }`}
                        >
                          <span class="flex min-w-0 items-center gap-3">
                            <span
                              class={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-all duration-200 ${
                                isDone
                                  ? 'bg-cobalt text-white scale-105'
                                  : 'border border-ridge/90 bg-snow group-hover:border-cobalt'
                              }`}
                              aria-hidden="true"
                            >
                              {isDone && (
                                <svg class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
                                  <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                                </svg>
                              )}
                            </span>
                            <span
                              class={`text-[0.87rem] leading-snug transition-colors ${
                                isDone ? 'text-muted-ink line-through' : 'font-medium text-pine'
                              }`}
                            >
                              {item.label}
                            </span>
                          </span>

                          <span class="flex shrink-0 items-center gap-1.5 font-data text-[10.5px]">
                            {item.rentable && (
                              <span class="hidden rounded-full bg-cobalt-soft px-2 py-0.5 font-semibold text-cobalt sm:inline-block">
                                Rentable
                              </span>
                            )}
                            <span class="rounded-full bg-glacier px-2 py-0.5 font-semibold text-slate-ink whitespace-nowrap">
                              {item.qty}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
