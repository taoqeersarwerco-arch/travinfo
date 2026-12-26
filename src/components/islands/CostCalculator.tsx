import { useMemo, useState } from 'preact/hooks';
import ratesData from '@/data/rates.json';

type DestKey = keyof typeof ratesData.destinations;
type StayTier = 'budget' | 'mid' | 'comfort';
type GearTier = 'basic' | 'performance' | 'own';
type CoachTier = 'none' | 'govt' | 'local' | 'private';

const formatInr = (n: number) =>
  `₹${Math.round(n).toLocaleString('en-IN')}`;

export default function CostCalculator({ initialDest = 'gulmarg' }: { initialDest?: DestKey }) {
  const [dest, setDest] = useState<DestKey>(initialDest);
  const [days, setDays] = useState(6);
  const [groupSize, setGroupSize] = useState(2);
  const [stayTier, setStayTier] = useState<StayTier>('mid');
  const [gearTier, setGearTier] = useState<GearTier>('basic');
  const [coachTier, setCoachTier] = useState<CoachTier>('local');
  const [copied, setCopied] = useState(false);

  const calc = useMemo(() => {
    const r = ratesData.destinations[dest];
    const nights = Math.max(1, days - 1);
    const stay = r.stayPerNight[stayTier] * nights;
    const meals = r.mealsPerDay * days;
    const lift = r.liftPassPerDay * days;
    const gear = r.gearRentPerDay[gearTier] * days;
    const effectiveCoach: CoachTier =
      coachTier === 'govt' && r.coachingPerDay.govt === 0 ? 'local' : coachTier;
    const coaching = r.coachingPerDay[effectiveCoach] * days;
    const transfer = Math.round(r.roundTripSharedTransfer / Math.max(1, groupSize));
    const total = stay + meals + lift + gear + coaching + transfer;

    return {
      label: r.label,
      state: r.state,
      sourceLabel: r.sourceLabel,
      sourceUrl: r.sourceUrl,
      govtUnavailable: coachTier === 'govt' && r.coachingPerDay.govt === 0,
      items: [
        { name: `Stay (${nights} nights, ${stayTier})`, amount: stay, color: 'bg-cobalt' },
        { name: `Meals (${days} days)`, amount: meals, color: 'bg-sky-500' },
        { name: 'Lift / Gondola passes', amount: lift, color: 'bg-moss' },
        { name: `Gear rental (${gearTier})`, amount: gear, color: 'bg-amber' },
        { name: `Coaching (${effectiveCoach})`, amount: coaching, color: 'bg-flare' },
        { name: `Shared road transfer (÷${groupSize})`, amount: transfer, color: 'bg-pine' },
      ],
      total,
      groupTotal: total * groupSize,
    };
  }, [dest, days, groupSize, stayTier, gearTier, coachTier]);

  const handleCopy = async () => {
    const summary = [
      `Travinfo Ski Estimate — ${calc.label} (${days} days, ${groupSize} traveler${groupSize > 1 ? 's' : ''})`,
      ...calc.items.map((i) => `• ${i.name}: ${formatInr(i.amount)}`),
      `Total per person (excl. flights): ${formatInr(calc.total)}`,
      `Verified baseline: ${ratesData.verifiedOn} | https://travinfo.fun/tools/ski-cost-calculator/`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {}
  };

  return (
    <div class="rounded-2xl border border-mist bg-paper p-5 shadow-xs sm:p-7">
      <div class="mb-6 flex flex-col gap-2 border-b border-mist pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="font-data text-[11px] font-semibold uppercase tracking-wider text-flare">Interactive Budget Tool</p>
          <h3 class="font-display text-2xl font-bold text-pine">Indian Ski Trip Cost Calculator</h3>
        </div>
        <span class="inline-flex w-fit items-center gap-1.5 rounded-full bg-moss-soft px-3 py-1 font-data text-[11px] font-semibold text-moss">
          Baseline checked {ratesData.verifiedOn}
        </span>
      </div>

      <div class="grid gap-6 lg:grid-cols-12">
        <div class="space-y-5 lg:col-span-7">
          <div>
            <label class="mb-2 block font-data text-xs font-semibold uppercase tracking-wider text-muted-ink">
              1. Destination
            </label>
            <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(Object.keys(ratesData.destinations) as DestKey[]).map((key) => {
                const active = dest === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setDest(key)}
                    class={`min-h-[44px] rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
                      active
                        ? 'border-cobalt bg-cobalt text-white shadow-xs'
                        : 'border-mist bg-snow text-pine hover:border-ridge hover:bg-glacier'
                    }`}
                  >
                    {ratesData.destinations[key].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div class="grid gap-5 sm:grid-cols-2">
            <div>
              <div class="mb-1.5 flex items-center justify-between text-sm">
                <label for="calc-days" class="font-semibold text-pine">Trip Length</label>
                <span class="font-data font-bold text-cobalt">{days} days</span>
              </div>
              <input
                id="calc-days"
                type="range"
                min={3}
                max={10}
                value={days}
                onInput={(e) => setDays(Number((e.target as HTMLInputElement).value))}
                class="w-full accent-cobalt"
              />
              <div class="mt-1 flex justify-between font-data text-[11px] text-muted-ink">
                <span>3d taster</span>
                <span>6d standard</span>
                <span>10d deep</span>
              </div>
            </div>

            <div>
              <div class="mb-1.5 flex items-center justify-between text-sm">
                <label for="calc-group" class="font-semibold text-pine">Group Size (cab split)</label>
                <span class="font-data font-bold text-cobalt">{groupSize} {groupSize === 1 ? 'person' : 'people'}</span>
              </div>
              <input
                id="calc-group"
                type="range"
                min={1}
                max={6}
                value={groupSize}
                onInput={(e) => setGroupSize(Number((e.target as HTMLInputElement).value))}
                class="w-full accent-cobalt"
              />
              <div class="mt-1 flex justify-between font-data text-[11px] text-muted-ink">
                <span>Solo</span>
                <span>Couple</span>
                <span>6-seat SUV</span>
              </div>
            </div>
          </div>

          <div class="grid gap-4 sm:grid-cols-3">
            <div>
              <label for="calc-stay" class="mb-1.5 block font-data text-[11px] font-semibold uppercase tracking-wider text-muted-ink">
                Stay Tier
              </label>
              <select
                id="calc-stay"
                value={stayTier}
                onChange={(e) => setStayTier((e.target as HTMLSelectElement).value as StayTier)}
                class="min-h-[44px] w-full rounded-xl border border-mist bg-snow px-3 text-sm font-medium text-pine"
              >
                <option value="budget">Budget / Hostel</option>
                <option value="mid">Mid-Range Hotel</option>
                <option value="comfort">Comfort / Resort</option>
              </select>
            </div>

            <div>
              <label for="calc-gear" class="mb-1.5 block font-data text-[11px] font-semibold uppercase tracking-wider text-muted-ink">
                Ski Equipment
              </label>
              <select
                id="calc-gear"
                value={gearTier}
                onChange={(e) => setGearTier((e.target as HTMLSelectElement).value as GearTier)}
                class="min-h-[44px] w-full rounded-xl border border-mist bg-snow px-3 text-sm font-medium text-pine"
              >
                <option value="basic">Rent Basic Set</option>
                <option value="performance">Rent Performance</option>
                <option value="own">Bring Own Gear</option>
              </select>
            </div>

            <div>
              <label for="calc-coach" class="mb-1.5 block font-data text-[11px] font-semibold uppercase tracking-wider text-muted-ink">
                Instruction
              </label>
              <select
                id="calc-coach"
                value={coachTier}
                onChange={(e) => setCoachTier((e.target as HTMLSelectElement).value as CoachTier)}
                class="min-h-[44px] w-full rounded-xl border border-mist bg-snow px-3 text-sm font-medium text-pine"
              >
                <option value="none">No Instructor</option>
                <option value="govt">Govt. Institute (IISM/ABVIMAS)</option>
                <option value="local">Local Group Coach</option>
                <option value="private">1-on-1 Private Coach</option>
              </select>
            </div>
          </div>

          {calc.govtUnavailable && (
            <p class="rounded-xl border border-amber/30 bg-amber-soft px-3.5 py-2.5 text-xs font-medium text-amber">
              Note: Kufri has no subsidized government ski institute — showing local coach baseline instead.
            </p>
          )}
        </div>

        <div class="flex flex-col justify-between rounded-2xl border border-mist bg-glacier p-5 lg:col-span-5">
          <div>
            <p class="font-data text-[11px] font-semibold uppercase tracking-wider text-muted-ink">
              Estimated per person (excl. flights)
            </p>
            <p class="mt-1 font-display text-4xl font-extrabold tracking-tight text-pine font-data">
              {formatInr(calc.total)}
            </p>
            <p class="mt-0.5 text-xs text-slate-ink">
              {calc.label}, {calc.state} · Group total ({groupSize}): <strong class="font-data text-pine">{formatInr(calc.groupTotal)}</strong>
            </p>

            {/* Stacked visual share bar */}
            <div class="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-mist">
              {calc.items.map((item) => {
                const pct = calc.total ? (item.amount / calc.total) * 100 : 0;
                return pct > 0 ? (
                  <div key={item.name} class={`${item.color} h-full`} style={{ width: `${pct.toFixed(1)}%` }} title={`${item.name}: ${formatInr(item.amount)}`} />
                ) : null;
              })}
            </div>

            <ul class="mt-4 space-y-2 text-sm">
              {calc.items.map((item) => (
                <li key={item.name} class="flex items-center justify-between gap-2">
                  <span class="flex items-center gap-2 text-slate-ink">
                    <span class={`inline-block h-2.5 w-2.5 shrink-0 rounded-sm ${item.color}`} />
                    <span class="truncate">{item.name}</span>
                  </span>
                  <span class="font-data font-semibold text-pine">{formatInr(item.amount)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div class="mt-5 space-y-2 border-t border-ridge/60 pt-4">
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopy}
                class="min-h-[44px] rounded-xl bg-pine px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-cobalt"
              >
                {copied ? '✓ Copied Summary' : 'Copy Breakdown'}
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `Ski Budget Estimate for ${calc.label} (${days} days, ${groupSize} ppl): ${formatInr(calc.total)}/person excl. flights. Built on https://travinfo.fun/tools/ski-cost-calculator/`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-moss bg-moss-soft px-3 py-2 text-xs font-semibold text-moss transition-colors hover:bg-moss hover:text-white"
              >
                Share on WhatsApp
              </a>
            </div>
            <p class="text-[11px] leading-snug text-muted-ink">
              Indicative planning estimate; peak New Year &amp; Feb surges add 15–35%. Ref:{' '}
              <a href={calc.sourceUrl} target="_blank" rel="noopener noreferrer" class="underline hover:text-cobalt">
                {calc.sourceLabel}
              </a>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
