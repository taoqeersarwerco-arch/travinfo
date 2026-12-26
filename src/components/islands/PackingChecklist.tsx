import { useEffect, useMemo, useState } from 'preact/hooks';
import packingData from '@/data/packing-items.json';

const STORAGE_KEY = 'travinfo-ski-packing-v1';

type MonthKey = 'dec' | 'jan' | 'feb' | 'mar';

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
  const pct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;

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
    <div class="rounded-[24px] border border-mist/85 bg-paper/92 p-5 shadow-card backdrop-blur-xl sm:p-7">
      <div class="mb-6 flex flex-col gap-4 border-b border-mist/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="font-data text-[11px] font-semibold uppercase tracking-[0.06em] text-cobalt">Interactive Checklist</p>
          <h3 class="mt-0.5 font-display text-2xl font-bold text-pine">Smart Ski Layering &amp; Packing List</h3>
          <p class="mt-1 text-sm text-muted-ink">Auto-saved in your browser — print or copy straight to WhatsApp.</p>
        </div>

        <div class="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={copyText}
            class="btn-glow press-tactile min-h-[40px] cursor-pointer rounded-full px-4 text-xs font-semibold"
          >
            {copied ? '✓ Copied!' : 'Copy for WhatsApp'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            class="press-tactile min-h-[40px] cursor-pointer rounded-full border border-mist bg-snow px-4 text-xs font-semibold text-pine hover:border-ridge hover:bg-glacier"
          >
            Print List
          </button>
          <button
            type="button"
            onClick={resetAll}
            class="press-tactile min-h-[40px] cursor-pointer rounded-full px-3 text-xs font-medium text-muted-ink hover:text-crimson"
          >
            Reset
          </button>
        </div>
      </div>

      <div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between no-print">
        <div class="tool-tray inline-flex w-fit items-center gap-1 rounded-full p-1">
          {(['dec', 'jan', 'feb', 'mar'] as MonthKey[]).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={month === m}
              onClick={() => setMonth(m)}
              class={`press-tactile min-h-[36px] cursor-pointer rounded-full px-3.5 text-xs font-semibold uppercase transition-all ${
                month === m ? 'tool-tray-active' : 'text-muted-ink hover:text-pine'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <label class="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-mist/80 bg-snow/75 px-3.5 py-2 text-xs font-semibold text-slate-ink">
          <input
            type="checkbox"
            checked={hideRentable}
            onChange={(e) => setHideRentable((e.target as HTMLInputElement).checked)}
            class="h-4 w-4 accent-cobalt"
          />
          Hide items rentable locally
        </label>
      </div>

      <div class="topo-dark mb-6 rounded-2xl p-4 text-white">
        <div class="mb-2 flex items-center justify-between text-xs font-data">
          <span class="font-medium text-white/75">Packing Progress</span>
          <span class="font-bold text-gold">{doneCount} / {totalCount} ({pct}%)</span>
        </div>
        <div class="h-2 w-full overflow-hidden rounded-full bg-white/15">
          <div
            class="h-full rounded-full transition-all duration-300"
            style={{ width: `${pct}%`, backgroundColor: 'var(--t-gold)' }}
          />
        </div>
      </div>

      <div class="grid gap-4 md:grid-cols-2">
        {filtered.map((group) => (
          <div key={group.id} class="rounded-2xl border border-mist/80 bg-snow/70 p-4 sm:p-5">
            <h4 class="mb-3 font-display text-base font-bold text-pine">{group.category}</h4>
            <ul class="space-y-1.5">
              {group.items.map((item) => {
                const isDone = Boolean(checked[item.id]);
                return (
                  <li key={item.id}>
                    <label class="flex cursor-pointer items-start gap-3 rounded-xl p-2 transition-colors hover:bg-paper">
                      <input
                        type="checkbox"
                        checked={isDone}
                        onChange={() => toggle(item.id)}
                        class="mt-1 h-4 w-4 shrink-0 accent-cobalt"
                      />
                      <span class="flex-1 text-sm leading-snug">
                        <span class={isDone ? 'text-muted-ink line-through' : 'font-medium text-pine'}>
                          {item.label}
                        </span>
                        <span class="mt-1 flex flex-wrap items-center gap-1.5 font-data text-[11px]">
                          <span class="rounded-full bg-glacier px-2 py-0.5 text-slate-ink">Qty: {item.qty}</span>
                          {item.rentable && (
                            <span class="rounded-full bg-cobalt-soft px-2 py-0.5 font-medium text-cobalt">Rentable</span>
                          )}
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
