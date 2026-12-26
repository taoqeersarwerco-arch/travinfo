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
  pros: string[];
  cons: string[];
  skipIf: string;
}

type SortKey = 'beginner' | 'budget' | 'snow' | 'elevation';

const Stars = ({ value }: { value: number }) => (
  <span class="font-data text-xs font-semibold text-cobalt" aria-label={`${value} out of 5`}>
    {'●'.repeat(value)}<span class="text-mist">{'●'.repeat(5 - value)}</span>
  </span>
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
    { key: 'beginner', label: 'Best for Beginners' },
    { key: 'budget', label: 'Lowest 6-Day Budget' },
    { key: 'snow', label: 'Snow Reliability' },
    { key: 'elevation', label: 'Highest Top Elevation' },
  ];

  return (
    <div class="rounded-2xl border border-mist bg-paper p-5 shadow-xs sm:p-7">
      <div class="mb-5 flex flex-col gap-4 border-b border-mist pb-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p class="font-data text-[11px] font-semibold uppercase tracking-wider text-cobalt">Side-by-Side Matrix</p>
          <h3 class="font-display text-2xl font-bold text-pine">Compare India’s 4 Ski Destinations</h3>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          {sortOptions.map((o) => (
            <button
              key={o.key}
              type="button"
              onClick={() => setSortBy(o.key)}
              class={`min-h-[38px] rounded-lg border px-3 text-xs font-semibold transition-colors ${
                sortBy === o.key
                  ? 'border-cobalt bg-cobalt text-white'
                  : 'border-mist bg-snow text-slate-ink hover:bg-glacier'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      <div class="mb-4 flex items-center justify-between gap-2 text-sm">
        <label class="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-ink">
          <input
            type="checkbox"
            checked={govtOnly}
            onChange={(e) => setGovtOnly((e.target as HTMLInputElement).checked)}
            class="h-4 w-4 accent-cobalt"
          />
          Only resorts with government ski institutes (IISM / GMVN / ABVIMAS)
        </label>
        <span class="hidden font-data text-xs text-muted-ink sm:inline">{sorted.length} hubs shown</span>
      </div>

      <div class="overflow-x-auto rounded-xl border border-mist">
        <table class="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead class="bg-glacier font-data text-[11px] uppercase tracking-wider text-pine">
            <tr>
              <th class="p-3.5">Destination</th>
              <th class="p-3.5">Elevation</th>
              <th class="p-3.5">6-Day Est.</th>
              <th class="p-3.5">Beginner Fit</th>
              <th class="p-3.5">Snow Score</th>
              <th class="p-3.5">Best Window</th>
              <th class="p-3.5">Honest Trade-Off (Con)</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-mist">
            {sorted.map((d) => (
              <tr key={d.slug} class="hover:bg-snow/90 transition-colors">
                <td class="p-3.5 align-top">
                  <a href={`/${d.guideSlug}/`} class="font-display text-base font-bold text-pine hover:text-cobalt">
                    {d.name}
                  </a>
                  <p class="text-xs text-muted-ink">{d.state}</p>
                  {d.govtInstitute && (
                    <span class="mt-1 inline-block rounded bg-moss-soft px-2 py-0.5 font-data text-[10px] font-semibold text-moss">
                      Govt. institute
                    </span>
                  )}
                </td>
                <td class="p-3.5 align-top font-data text-xs text-pine">
                  {d.elevationBaseM.toLocaleString('en-IN')}–{d.elevationTopM.toLocaleString('en-IN')} m
                </td>
                <td class="p-3.5 align-top font-data font-bold text-pine">
                  ₹{d.avgBudget6DayInr.toLocaleString('en-IN')}
                </td>
                <td class="p-3.5 align-top"><Stars value={d.beginnerFriendliness} /></td>
                <td class="p-3.5 align-top"><Stars value={d.snowReliability} /></td>
                <td class="p-3.5 align-top text-xs font-medium text-slate-ink">{d.bestWindow}</td>
                <td class="max-w-[230px] p-3.5 align-top text-xs leading-relaxed text-slate-ink">
                  {d.cons[0]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
