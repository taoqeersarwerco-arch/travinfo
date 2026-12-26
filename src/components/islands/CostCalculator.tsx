import { useMemo, useState } from 'preact/hooks';
import ratesData from '@/data/rates.json';

type DestKey = keyof typeof ratesData.destinations;
type StayTier = 'budget' | 'mid' | 'comfort';
type GearTier = 'basic' | 'performance' | 'own';
type CoachTier = 'none' | 'govt' | 'local' | 'private';

const formatInr = (n: number) =>
  `₹${Math.round(n).toLocaleString('en-IN')}`;

const STAY_OPTIONS: { key: StayTier; label: string; hint: string }[] = [
  { key: 'budget', label: 'Budget', hint: 'Hostel / guesthouse' },
  { key: 'mid', label: 'Mid-Range', hint: '3★ heated hotel' },
  { key: 'comfort', label: 'Comfort', hint: 'Resort / ski-in' },
];

const GEAR_OPTIONS: { key: GearTier; label: string; hint: string }[] = [
  { key: 'basic', label: 'Basic Rental', hint: 'Learner set' },
  { key: 'performance', label: 'Performance', hint: 'Carving / newer' },
  { key: 'own', label: 'Bring Own', hint: '₹0 rental' },
];

const COACH_OPTIONS: { key: CoachTier; label: string; hint: string }[] = [
  { key: 'none', label: 'None', hint: 'Self-guided' },
  { key: 'govt', label: 'Govt. Institute', hint: 'IISM / ABVIMAS' },
  { key: 'local', label: 'Group Coach', hint: 'Local instructor' },
  { key: 'private', label: 'Private 1-on-1', hint: 'Dedicated pro' },
];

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

    // Harmonious theme-reactive luminance ramp for stacked bar & ledger dots
    return {
      label: r.label,
      state: r.state,
      sourceLabel: r.sourceLabel,
      sourceUrl: r.sourceUrl,
      govtUnavailable: coachTier === 'govt' && r.coachingPerDay.govt === 0,
      items: [
        { name: `Stay (${nights} nights, ${stayTier})`, amount: stay, opacity: 1, useGold: true },
        { name: `Coaching (${effectiveCoach})`, amount: coaching, opacity: 0.72, useGold: true },
        { name: 'Lift / Gondola passes', amount: lift, opacity: 0.5, useGold: true },
        { name: `Meals (${days} days)`, amount: meals, opacity: 0.72, useGold: false },
        { name: `Gear rental (${gearTier})`, amount: gear, opacity: 0.48, useGold: false },
        { name: `Shared transfer (÷${groupSize})`, amount: transfer, opacity: 0.28, useGold: false },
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

  const daysPct = ((days - 3) / (10 - 3)) * 100;
  const groupPct = ((groupSize - 1) / (6 - 1)) * 100;

  return (
    <div class="grid gap-5 lg:grid-cols-12 lg:items-stretch">
      {/* LEFT 7 COLS: Frosted Light Control Surface */}
      <div class="flex flex-col justify-between rounded-[24px] border border-mist/85 bg-paper/92 p-5 shadow-card backdrop-blur-xl sm:p-7 lg:col-span-7">
        <div class="space-y-6">
          <div class="flex flex-wrap items-start justify-between gap-3 border-b border-mist/80 pb-4">
            <div>
              <p class="font-data text-[11px] font-semibold uppercase tracking-[0.06em] text-cobalt">Budget Estimator</p>
              <h3 class="mt-0.5 font-display text-2xl font-bold text-pine">Indian Ski Trip Cost Calculator</h3>
            </div>
            <span class="inline-flex items-center gap-1.5 rounded-full border border-moss/20 bg-moss-soft px-3 py-1 font-data text-[11px] font-semibold text-moss">
              <span class="h-1.5 w-1.5 rounded-full bg-moss" aria-hidden="true"></span>
              Checked {ratesData.verifiedOn}
            </span>
          </div>

          {/* 1. Destination segmented pill tray */}
          <fieldset>
            <legend class="mb-2 block font-data text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-ink">
              Destination
            </legend>
            <div class="tool-tray grid grid-cols-2 gap-1 rounded-2xl p-1 sm:grid-cols-4">
              {(Object.keys(ratesData.destinations) as DestKey[]).map((key) => {
                const active = dest === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDest(key)}
                    class={`press-tactile min-h-[40px] cursor-pointer rounded-xl px-2.5 text-sm font-semibold transition-all ${
                      active ? 'tool-tray-active' : 'text-muted-ink hover:text-pine'
                    }`}
                  >
                    {ratesData.destinations[key].label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 2. Sliders */}
          <div class="grid gap-5 sm:grid-cols-2">
            <div class="rounded-2xl border border-mist/70 bg-snow/70 p-4">
              <div class="mb-2.5 flex items-center justify-between text-sm">
                <label for="calc-days" class="font-semibold text-pine">Trip Length</label>
                <span class="rounded-full bg-cobalt-soft px-2.5 py-0.5 font-data text-xs font-bold text-cobalt">
                  {days} days
                </span>
              </div>
              <input
                id="calc-days"
                type="range"
                min={3}
                max={10}
                value={days}
                onInput={(e) => setDays(Number((e.target as HTMLInputElement).value))}
                class="alpine-slider"
                style={{
                  background: `linear-gradient(90deg, var(--t-accent) ${daysPct}%, color-mix(in srgb, var(--t-mist) 85%, transparent) ${daysPct}%)`,
                }}
              />
              <div class="mt-2 flex justify-between font-data text-[11px] text-muted-ink">
                <span>3d taster</span>
                <span>6d standard</span>
                <span>10d deep</span>
              </div>
            </div>

            <div class="rounded-2xl border border-mist/70 bg-snow/70 p-4">
              <div class="mb-2.5 flex items-center justify-between text-sm">
                <label for="calc-group" class="font-semibold text-pine">Group Size</label>
                <span class="rounded-full bg-cobalt-soft px-2.5 py-0.5 font-data text-xs font-bold text-cobalt">
                  {groupSize} {groupSize === 1 ? 'solo' : 'people'}
                </span>
              </div>
              <input
                id="calc-group"
                type="range"
                min={1}
                max={6}
                value={groupSize}
                onInput={(e) => setGroupSize(Number((e.target as HTMLInputElement).value))}
                class="alpine-slider"
                style={{
                  background: `linear-gradient(90deg, var(--t-accent) ${groupPct}%, color-mix(in srgb, var(--t-mist) 85%, transparent) ${groupPct}%)`,
                }}
              />
              <div class="mt-2 flex justify-between font-data text-[11px] text-muted-ink">
                <span>Solo</span>
                <span>Couple</span>
                <span>6-seat SUV</span>
              </div>
            </div>
          </div>

          {/* 3. Direct tactile pill selectors (replaces native dropdowns & removes dead space) */}
          <div class="space-y-4">
            <div class="grid gap-4 sm:grid-cols-2">
              <fieldset>
                <legend class="mb-1.5 block font-data text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-ink">
                  Stay Tier
                </legend>
                <div class="tool-tray grid grid-cols-3 gap-1 rounded-2xl p-1">
                  {STAY_OPTIONS.map((opt) => {
                    const active = stayTier === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setStayTier(opt.key)}
                        class={`press-tactile flex min-h-[44px] cursor-pointer flex-col items-center justify-center rounded-xl px-2 py-1 text-center transition-all ${
                          active ? 'tool-tray-active' : 'text-muted-ink hover:text-pine'
                        }`}
                      >
                        <span class="text-xs font-semibold leading-tight">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset>
                <legend class="mb-1.5 block font-data text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-ink">
                  Ski Equipment
                </legend>
                <div class="tool-tray grid grid-cols-3 gap-1 rounded-2xl p-1">
                  {GEAR_OPTIONS.map((opt) => {
                    const active = gearTier === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setGearTier(opt.key)}
                        class={`press-tactile flex min-h-[44px] cursor-pointer flex-col items-center justify-center rounded-xl px-2 py-1 text-center transition-all ${
                          active ? 'tool-tray-active' : 'text-muted-ink hover:text-pine'
                        }`}
                      >
                        <span class="text-xs font-semibold leading-tight">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </div>

            <fieldset>
              <legend class="mb-1.5 block font-data text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-ink">
                Instruction
              </legend>
              <div class="tool-tray grid grid-cols-2 gap-1 rounded-2xl p-1 sm:grid-cols-4">
                {COACH_OPTIONS.map((opt) => {
                  const active = coachTier === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCoachTier(opt.key)}
                      class={`press-tactile flex min-h-[46px] cursor-pointer flex-col items-center justify-center rounded-xl px-2 py-1.5 text-center transition-all ${
                        active ? 'tool-tray-active' : 'text-muted-ink hover:text-pine'
                      }`}
                    >
                      <span class="text-xs font-semibold leading-tight">{opt.label}</span>
                      <span class="mt-0.5 text-[10px] opacity-70">{opt.hint}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>

          {calc.govtUnavailable && (
            <p class="rounded-2xl border border-amber/30 bg-amber-soft px-4 py-2.5 text-xs font-medium text-amber">
              Note: Kufri has no subsidized government ski institute — showing local coach baseline instead.
            </p>
          )}
        </div>
      </div>

      {/* RIGHT 5 COLS: Atmospheric Dark Receipt Card (matches hero & DestinationStage instruments) */}
      <div class="topo-dark flex flex-col justify-between rounded-[24px] p-6 text-white shadow-float ring-1 ring-inset ring-white/12 sm:p-7 lg:col-span-5">
        <div>
          <div class="flex items-start justify-between gap-2">
            <div>
              <p class="font-data text-[11px] font-semibold uppercase tracking-[0.08em] text-white/60">
                Per person · excl. flights
              </p>
              <p class="mt-1 font-display text-4xl font-bold tracking-tight text-white font-data sm:text-[2.75rem] sm:leading-none">
                {formatInr(calc.total)}
              </p>
            </div>
            <span class="shrink-0 rounded-full border border-white/16 bg-white/10 px-3 py-1 font-data text-[11px] font-semibold text-gold backdrop-blur-md">
              {calc.label}
            </span>
          </div>

          <p class="mt-2 text-xs text-white/70">
            {calc.state} · Group total ({groupSize}): <strong class="font-data text-white">{formatInr(calc.groupTotal)}</strong>
          </p>

          {/* Harmonious theme-reactive proportion bar */}
          <div class="mt-5 flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-white/10 p-0.5">
            {calc.items.map((item) => {
              const pct = calc.total ? (item.amount / calc.total) * 100 : 0;
              return pct > 0 ? (
                <div
                  key={item.name}
                  class="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${pct.toFixed(1)}%`,
                    backgroundColor: item.useGold ? 'var(--t-gold)' : '#FFFFFF',
                    opacity: item.opacity,
                  }}
                  title={`${item.name}: ${formatInr(item.amount)}`}
                />
              ) : null;
            })}
          </div>

          {/* Crisp hairline ledger */}
          <ul class="mt-5 divide-y divide-white/10 text-sm">
            {calc.items.map((item) => {
              const share = calc.total ? Math.round((item.amount / calc.total) * 100) : 0;
              return (
                <li key={item.name} class="flex items-center justify-between gap-3 py-2.5">
                  <span class="flex min-w-0 items-center gap-2.5 text-white/82">
                    <span
                      class="inline-block h-2 w-2 shrink-0 rounded-full"
                      style={{
                        backgroundColor: item.useGold ? 'var(--t-gold)' : '#FFFFFF',
                        opacity: item.opacity,
                      }}
                    />
                    <span class="truncate">{item.name}</span>
                  </span>
                  <span class="flex shrink-0 items-baseline gap-2">
                    <span class="font-data text-[10px] text-white/45">{share}%</span>
                    <span class="font-data font-semibold text-white">{formatInr(item.amount)}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <div class="mt-6 space-y-3 border-t border-white/12 pt-5">
          <div class="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              class="btn-glow press-tactile min-h-[44px] cursor-pointer rounded-full px-4 py-2 text-xs font-semibold"
            >
              {copied ? '✓ Copied summary' : 'Copy breakdown'}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Ski Budget Estimate for ${calc.label} (${days} days, ${groupSize} ppl): ${formatInr(calc.total)}/person excl. flights. Built on https://travinfo.fun/tools/ski-cost-calculator/`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              class="press-tactile inline-flex min-h-[44px] items-center justify-center rounded-full border border-white/22 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/18"
            >
              Share on WhatsApp
            </a>
          </div>
          <p class="text-[11px] leading-snug text-white/55">
            Peak New Year &amp; Feb surges add 15–35%. Ref:{' '}
            <a href={calc.sourceUrl} target="_blank" rel="noopener noreferrer" class="underline text-gold/90 hover:text-white">
              {calc.sourceLabel}
            </a>.
          </p>
        </div>
      </div>
    </div>
  );
}
