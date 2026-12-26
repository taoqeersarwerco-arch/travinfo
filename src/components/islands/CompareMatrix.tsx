import { useMemo, useState } from 'preact/hooks';

export interface CompareDest {
  slug: string;
  name: string;
  state: string;
  guideSlug: string;
  elevationBaseM: number;
  elevationTopM: number;
  beginnerFriendliness: number;
  snowReliability: number;
  crowdLevel: string;
  bestWindow: string;
  avgBudget6DayInr: number;
  nearestAirport: string;
  govtInstitute?: string;
  heroImage?: string;
  pros: string[];
  cons: string[];
  skipIf: string;
}

type SortKey = 'beginner' | 'budget' | 'snow' | 'elevation';

const DotMeter = ({ value, label }: { value: number; label: string }) => (
  <div>
    <p class="font-data text-[10px] font-semibold uppercase tracking-[0.06em] text-muted-ink lg:hidden">
      {label}
    </p>
    <span class="inline-flex items-center gap-1" aria-label={`${label} ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          class={`h-2 w-2 rounded-full ${
            n <= value ? 'bg-cobalt' : 'bg-mist/85'
          }`}
        />
      ))}
      <span class="ml-1 font-data text-[11px] font-semibold text-slate-ink">{value}/5</span>
    </span>
  </div>
);

export default function CompareMatrix({ destinations }: { destinations: CompareDest[] }) {
  const [sortBy, setSortBy] = useState<SortKey>('beginner');
  const [govtOnly, setGovtOnly] = useState(false);

  const sorted = useMemo(() => {
    const filtered = govtOnly ? destinations.filter((d) => Boolean(d.govtInstitute)) : destinations;
    return [...filtered].sort((a, b) => {
      if (sortBy === 'budget') return a.avgBudget6DayInr - b.avgBudget6DayInr;
      if (sortBy === 'snow') return b.snowReliability - a.snowReliability;
      if (sortBy === 'elevation') return b.elevationTopM - a.elevationTopM;
      return b.beginnerFriendliness - a.beginnerFriendliness;
    });
  }, [destinations, sortBy, govtOnly]);

  const sortOptions: { key: SortKey; label: string }[] = [
    { key: 'beginner', label: 'Beginner Fit' },
    { key: 'budget', label: 'Lowest Budget' },
    { key: 'snow', label: 'Best Snow' },
    { key: 'elevation', label: 'Highest Peak' },
  ];

  const activeMetricLabel = sortOptions.find((o) => o.key === sortBy)?.label || 'Beginner Fit';

  return (
    <div class="rounded-[28px] border border-mist/80 bg-paper/70 p-2 shadow-card backdrop-blur-xl sm:p-2.5">
      <div class="rounded-[22px] bg-paper p-5 sm:p-7">
        {/* Top Header + Recessed Sort Pill Tray */}
        <div class="mb-6 flex flex-col gap-4 border-b border-mist/80 pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p class="font-data text-[11px] font-semibold uppercase tracking-[0.08em] text-cobalt">
              Side-by-Side Matrix
            </p>
            <h2 class="mt-0.5 font-display text-2xl font-bold text-pine sm:text-3xl">
              Compare India’s 4 Ski Destinations
            </h2>
          </div>

          <div
            role="group"
            aria-label="Sort ski destinations"
            class="tool-tray inline-flex flex-wrap items-center gap-1 rounded-full p-1 w-fit"
          >
            {sortOptions.map((o) => {
              const active = sortBy === o.key;
              return (
                <button
                  key={o.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSortBy(o.key)}
                  class={`press-tactile cursor-pointer rounded-full px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                    active ? 'tool-tray-active' : 'text-muted-ink hover:text-pine'
                  }`}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter Toggle Bar */}
        <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
          <label class="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-mist/85 bg-snow/80 px-4 py-2 text-xs font-semibold text-slate-ink transition-colors hover:border-ridge">
            <input
              type="checkbox"
              checked={govtOnly}
              onChange={(e) => setGovtOnly((e.target as HTMLInputElement).checked)}
              class="h-4 w-4 accent-cobalt"
            />
            <span>Only hubs with government institutes (IISM / GMVN / ABVIMAS)</span>
          </label>
          <span class="font-data text-xs text-muted-ink">
            Showing <strong class="text-pine">{sorted.length}</strong> hubs · Sorted by <strong class="text-cobalt">{activeMetricLabel}</strong>
          </span>
        </div>

        {/* Column Labels (Desktop) */}
        <div class="hidden grid-cols-12 items-center gap-4 px-4 pb-2.5 font-data text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-ink lg:grid">
          <div class="col-span-3">Destination</div>
          <div class="col-span-2">Elevation &amp; Budget</div>
          <div class="col-span-2">Beginner Fit</div>
          <div class="col-span-2">Snow Reliability</div>
          <div class="col-span-3">Window &amp; Key Trade-Off</div>
        </div>

        {/* Ranked Interactive Hub Rows */}
        <div class="space-y-3">
          {sorted.map((d, idx) => {
            const isTop = idx === 0;
            const rankStr = String(idx + 1).padStart(2, '0');
            return (
              <a
                key={d.slug}
                href={`/${d.guideSlug}/`}
                class={`group grid grid-cols-1 items-center gap-4 rounded-[20px] p-4 transition-all duration-300 lg:grid-cols-12 lg:px-5 lg:py-4 ${
                  isTop
                    ? 'border border-cobalt/28 bg-cobalt-soft/45 shadow-sm hover:border-cobalt/50 hover:bg-cobalt-soft/65'
                    : 'border border-mist/80 bg-snow/65 hover:border-ridge hover:bg-paper hover:shadow-card'
                }`}
              >
                {/* Destination Identity */}
                <div class="flex items-center gap-3.5 lg:col-span-3">
                  <span
                    class={`hidden font-data text-xs font-bold sm:inline-block ${
                      isTop ? 'text-cobalt' : 'text-muted-ink/70'
                    }`}
                  >
                    {rankStr}
                  </span>
                  <div class="aspect-square w-14 shrink-0 overflow-hidden rounded-[13px] bg-glacier shadow-xs">
                    {d.heroImage && (
                      <img
                        src={d.heroImage}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-108"
                      />
                    )}
                  </div>
                  <div class="min-w-0">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span class="font-display text-lg font-bold text-pine transition-colors group-hover:text-cobalt">
                        {d.name}
                      </span>
                      {isTop && (
                        <span class="rounded-full bg-cobalt px-2 py-0.5 font-data text-[9px] font-bold uppercase tracking-[0.06em] text-white">
                          Top Pick
                        </span>
                      )}
                    </div>
                    <p class="text-xs text-muted-ink">{d.state}</p>
                    {d.govtInstitute && (
                      <span class="mt-1 inline-block rounded-full bg-moss-soft px-2 py-0.5 font-data text-[10px] font-semibold text-moss">
                        Govt. institute
                      </span>
                    )}
                  </div>
                </div>

                {/* Elevation + Budget */}
                <div class="flex items-baseline justify-between gap-3 border-t border-mist/60 pt-3 lg:block lg:border-t-0 lg:pt-0 lg:col-span-2">
                  <p class="font-display text-lg font-bold text-pine font-data">
                    ₹{d.avgBudget6DayInr.toLocaleString('en-IN')}
                    <span class="ml-1 font-sans text-[11px] font-normal text-muted-ink">/ 6d</span>
                  </p>
                  <p class="font-data text-xs text-slate-ink">
                    {d.elevationBaseM.toLocaleString('en-IN')}–{d.elevationTopM.toLocaleString('en-IN')} m
                  </p>
                </div>

                {/* Beginner Fit */}
                <div class="grid grid-cols-2 gap-3 lg:contents">
                  <div class="lg:col-span-2">
                    <DotMeter value={d.beginnerFriendliness} label="Beginner Fit" />
                  </div>

                  {/* Snow Score */}
                  <div class="lg:col-span-2">
                    <DotMeter value={d.snowReliability} label="Snow Score" />
                  </div>
                </div>

                {/* Best Window + Honest Trade-off + Arrow */}
                <div class="flex items-center justify-between gap-3 border-t border-mist/60 pt-3 lg:border-t-0 lg:pt-0 lg:col-span-3">
                  <div class="min-w-0">
                    <p class="font-data text-[11px] font-semibold text-cobalt">{d.bestWindow}</p>
                    <p class="mt-0.5 line-clamp-2 text-xs leading-snug text-slate-ink">{d.cons[0]}</p>
                  </div>
                  <span
                    class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-paper text-sm font-semibold text-pine shadow-xs ring-1 ring-mist/80 transition-all duration-200 group-hover:translate-x-0.5 group-hover:bg-cobalt group-hover:text-white group-hover:ring-cobalt"
                    aria-hidden="true"
                  >
                    →
                  </span>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </div>
  );
}
