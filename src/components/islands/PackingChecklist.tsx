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
    <div class="rounded-2xl border border-mist bg-paper p-5 shadow-xs sm:p-7">
      <div class="mb-5 flex flex-col gap-3 border-b border-mist pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="font-data text-[11px] font-semibold uppercase tracking-wider text-cobalt">Interactive Checklist</p>
          <h3 class="font-display text-2xl font-bold text-pine">Smart Ski Layering &amp; Packing List</h3>
          <p class="mt-1 text-sm text-muted-ink">Auto-saved in your browser — print or copy straight to WhatsApp.</p>
        </div>

        <div class="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={copyText}
            class="min-h-[40px] rounded-lg bg-pine px-3.5 text-xs font-semibold text-white hover:bg-cobalt"
          >
            {copied ? '✓ Copied!' : 'Copy for WhatsApp'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            class="min-h-[40px] rounded-lg border border-mist bg-snow px-3.5 text-xs font-semibold text-pine hover:bg-glacier"
          >
            Print List
          </button>
          <button
            type="button"
            onClick={resetAll}
            class="min-h-[40px] rounded-lg px-2.5 text-xs font-medium text-muted-ink hover:text-crimson"
          >
            Reset
          </button>
        </div>
      </div>

      <div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between no-print">
        <div class="flex flex-wrap items-center gap-2">
          <span class="font-data text-xs font-semibold uppercase text-muted-ink">Month:</span>
          {(['dec', 'jan', 'feb', 'mar'] as MonthKey[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMonth(m)}
              class={`min-h-[38px] rounded-lg border px-3 text-xs font-semibold uppercase transition-colors ${
                month === m
                  ? 'border-cobalt bg-cobalt text-white'
                  : 'border-mist bg-snow text-pine hover:bg-glacier'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <label class="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-ink">
          <input
            type="checkbox"
            checked={hideRentable}
            onChange={(e) => setHideRentable((e.target as HTMLInputElement).checked)}
            class="h-4 w-4 accent-cobalt"
          />
          Hide items rentable locally
        </label>
      </div>

      <div class="mb-6">
        <div class="mb-1.5 flex items-center justify-between text-xs font-data">
          <span class="font-semibold text-pine">Packing Progress</span>
          <span class="font-bold text-moss">{doneCount} / {totalCount} ({pct}%)</span>
        </div>
        <div class="h-2.5 w-full overflow-hidden rounded-full bg-glacier">
          <div class="h-full rounded-full bg-moss transition-all duration-300" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div class="grid gap-5 md:grid-cols-2">
        {filtered.map((group) => (
          <div key={group.id} class="rounded-xl border border-mist bg-snow/70 p-4">
            <h4 class="mb-3 font-display text-base font-bold text-pine">{group.category}</h4>
            <ul class="space-y-2">
              {group.items.map((item) => {
                const isDone = Boolean(checked[item.id]);
                return (
                  <li key={item.id}>
                    <label class="flex cursor-pointer items-start gap-3 rounded-lg p-1.5 transition-colors hover:bg-paper">
                      <input
                        type="checkbox"
                        checked={isDone}
                        onChange={() => toggle(item.id)}
                        class="mt-1 h-4 w-4 shrink-0 accent-moss"
                      />
                      <span class="flex-1 text-sm leading-snug">
                        <span class={isDone ? 'text-muted-ink line-through' : 'font-medium text-pine'}>
                          {item.label}
                        </span>
                        <span class="mt-1 flex flex-wrap items-center gap-1.5 font-data text-[11px]">
                          <span class="rounded bg-glacier px-1.5 py-0.5 text-slate-ink">Qty: {item.qty}</span>
                          {item.rentable && (
                            <span class="rounded bg-cobalt-soft px-1.5 py-0.5 text-cobalt">Rentable</span>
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
