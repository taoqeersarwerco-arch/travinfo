import { useEffect, useMemo, useState } from 'preact/hooks';
import quizConfig from '@/data/quiz-weights.json';

type ResortSlug = 'gulmarg' | 'auli' | 'solang' | 'kufri';

interface ResortMeta {
  name: string;
  short: string;
  state: string;
  guide: string;
  budget: string;
  elevation: string;
  heroImage: string;
  archetype: string;
  why: string;
  bestMove: string;
}

const META: Record<ResortSlug, ResortMeta> = {
  gulmarg: {
    name: 'Gulmarg',
    short: 'Gulmarg',
    state: 'Jammu & Kashmir',
    guide: '/gulmarg-skiing-guide/',
    budget: '~₹36,000 / 6 days',
    elevation: '3,980 m peak',
    heroImage: '/images/migrated/gulmarg-gondola-lift-mountain-kashmir.webp',
    archetype: 'Powder Chaser',
    why: 'Deepest natural powder, fastest airport-to-slope transfer (Srinagar), Gondola vertical to 3,980 m, and IISM courses.',
    bestMove: 'Book Phase 1/2 Gondola slots early and check wind-hold updates.',
  },
  auli: {
    name: 'Auli',
    short: 'Auli',
    state: 'Uttarakhand',
    guide: '/auli-skiing-guide/',
    budget: '~₹27,000 / 6 days',
    elevation: '3,050 m peak',
    heroImage: '/images/migrated/auli-ski-resort-nanda-devi-view.webp',
    archetype: 'Focused Carver',
    why: 'Calm, groomed beginner meadows with Nanda Devi views — India’s least intimidating first-week learning hill.',
    bestMove: 'Target mid-January to February and split the Dehradun–Joshimath drive.',
  },
  solang: {
    name: 'Solang Valley',
    short: 'Solang',
    state: 'Himachal Pradesh',
    guide: '/solang-valley-skiing-guide/',
    budget: '~₹22,000 / 6 days',
    elevation: '3,150 m peak',
    heroImage: '/images/migrated/solang-valley-winter-forest-chairlift.webp',
    archetype: 'Valley Explorer',
    why: 'Great for mixed groups pairing short ski sessions with Manali stays, cafés, and ABVIMAS certified courses.',
    bestMove: 'Leave Manali before 7:00 AM to beat weekend traffic jams.',
  },
  kufri: {
    name: 'Kufri',
    short: 'Kufri',
    state: 'Himachal Pradesh',
    guide: '/kufri-skiing-guide/',
    budget: '~₹16,000 / short trip',
    elevation: '2,720 m peak',
    heroImage: '/images/migrated/kufri-fagu-snowy-pine-forest.webp',
    archetype: 'Snow Taster',
    why: 'Lowest-cost 1-day snow taster near Shimla — ideal for families wanting an easy introduction without multi-day commitment.',
    bestMove: 'Base in Shimla and confirm active snow cover before heading up.',
  },
};

const GATE_LABELS = [
  { tag: 'Gate 01', name: 'Base Camp Budget', alt: 2400 },
  { tag: 'Gate 02', name: 'Snow Window', alt: 2850 },
  { tag: 'Gate 03', name: 'Run Style', alt: 3350 },
  { tag: 'Gate 04', name: 'Road Tolerance', alt: 3980 },
];

const RESORT_KEYS: ResortSlug[] = ['gulmarg', 'auli', 'solang', 'kufri'];

// Coordinates along the SVG slope track for the animated skier marker
const TRACK_PTS = [
  { x: 26, y: 74 },
  { x: 96, y: 58 },
  { x: 168, y: 42 },
  { x: 240, y: 26 },
  { x: 312, y: 12 },
];

export default function ResortQuiz() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, { value: string; scores: Record<ResortSlug, number> }>>({});
  const [lastBoost, setLastBoost] = useState<Record<ResortSlug, number> | null>(null);
  const [copied, setCopied] = useState(false);

  const totalSteps = quizConfig.questions.length;
  const maxScore = totalSteps * 5;
  const done = step >= totalSteps;

  const scores = useMemo(() => {
    const totals: Record<ResortSlug, number> = { gulmarg: 0, auli: 0, solang: 0, kufri: 0 };
    Object.values(answers).forEach((entry) => {
      RESORT_KEYS.forEach((k) => {
        totals[k] += entry.scores[k] || 0;
      });
    });
    return totals;
  }, [answers]);

  const ranked = useMemo(() => {
    return RESORT_KEYS.map((slug) => ({
      slug,
      score: scores[slug],
      pct: Math.round((scores[slug] / Math.max(1, maxScore)) * 100),
    })).sort((a, b) => b.score - a.score);
  }, [scores, maxScore]);

  const currentLeader = ranked[0];
  const hasPlayed = Object.keys(answers).length > 0;
  const currentAlt = done ? 3980 : GATE_LABELS[Math.min(step, GATE_LABELS.length - 1)]?.alt ?? 2400;
  const markerPt = TRACK_PTS[Math.min(step, TRACK_PTS.length - 1)];

  const choose = (qid: string, value: string, optScores: Record<ResortSlug, number>) => {
    setAnswers((prev) => ({ ...prev, [qid]: { value, scores: optScores } }));
    setLastBoost(optScores);
    setStep((s) => Math.min(totalSteps, s + 1));
    setTimeout(() => setLastBoost(null), 900);
  };

  const goBack = () => {
    if (step > 0) setStep((s) => s - 1);
  };

  const reset = () => {
    setAnswers({});
    setLastBoost(null);
    setStep(0);
    setCopied(false);
  };

  // Arcade keyboard controls (1 / 2 / 3 to pass gate, Backspace to step back)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;
      if (done) return;
      const q = quizConfig.questions[step];
      if (!q) return;
      const idx = ['1', '2', '3'].indexOf(e.key);
      if (idx !== -1 && q.options[idx]) {
        const opt = q.options[idx];
        choose(q.id, opt.value, opt.scores as Record<ResortSlug, number>);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, done]);

  const handleShare = async () => {
    const winner = META[ranked[0].slug];
    const text = `I played Travinfo's Summit Run and matched with ${winner.name} (${ranked[0].pct}% match · ${winner.archetype})! Play yours: https://travinfo.fun/tools/resort-finder/`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {}
  };

  const q = quizConfig.questions[step];

  return (
    <div class="rounded-[28px] border border-mist/80 bg-paper/70 p-2 shadow-card backdrop-blur-xl sm:p-2.5">
      <div class="space-y-5 rounded-[22px] bg-paper p-5 sm:p-7">
        {/* Top Game Header + Controls */}
        <div class="flex flex-wrap items-start justify-between gap-3 border-b border-mist/80 pb-4">
          <div>
            <p class="font-data text-[11px] font-semibold uppercase tracking-[0.08em] text-cobalt">
              Summit Run · Mini-Game
            </p>
            <h3 class="mt-0.5 font-display text-2xl font-bold text-pine sm:text-3xl">
              Match Your Himalayan Ski Hub
            </h3>
            <p class="mt-1 text-xs text-muted-ink sm:text-sm">
              Clear 4 mountain gates — watch Gulmarg, Auli, Solang &amp; Kufri race live after every pick.
            </p>
          </div>

          <div class="flex items-center gap-2">
            {step > 0 && !done && (
              <button
                type="button"
                onClick={goBack}
                class="press-tactile min-h-[38px] cursor-pointer rounded-full border border-mist bg-snow px-3.5 text-xs font-semibold text-pine hover:border-ridge hover:bg-glacier"
              >
                ← Back
              </button>
            )}
            {hasPlayed && (
              <button
                type="button"
                onClick={reset}
                class="press-tactile min-h-[38px] cursor-pointer rounded-full border border-mist bg-snow px-3.5 text-xs font-semibold text-slate-ink hover:border-ridge hover:bg-glacier"
              >
                Replay
              </button>
            )}
          </div>
        </div>

        {/* LIVE .topo-dark SLOPE TRACK + REAL-TIME 4-HUB RACE BARS */}
        <div class="topo-dark rounded-[22px] p-5 text-white ring-1 ring-inset ring-white/12 sm:p-6">
          <div class="grid gap-6 lg:grid-cols-12 lg:items-center">
            {/* Left 6 Cols: Animated SVG Summit Ascent Track */}
            <div class="lg:col-span-6">
              <div class="mb-2 flex items-center justify-between text-[11px] font-data">
                <span class="font-semibold uppercase tracking-[0.06em] text-white/65">
                  {done ? 'Summit Reached' : `Checkpoint ${step + 1} / ${totalSteps}`}
                </span>
                <span class="font-bold text-gold">
                  {currentAlt.toLocaleString('en-IN')} m alt.
                </span>
              </div>

              <svg viewBox="0 0 340 90" class="h-auto w-full overflow-visible" aria-hidden="true">
                <defs>
                  <linearGradient id="game-slope-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" style="stop-color: var(--t-gold); stop-opacity: 0.25" />
                    <stop offset="100%" style="stop-color: var(--t-gold); stop-opacity: 0" />
                  </linearGradient>
                </defs>
                {/* Background mountain profile */}
                <path
                  d="M 26 74 Q 96 58, 168 42 T 312 12 L 312 86 L 26 86 Z"
                  fill="url(#game-slope-fill)"
                />
                {/* Dashed track */}
                <path
                  d="M 26 74 L 96 58 L 168 42 L 240 26 L 312 12"
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  stroke-width="2"
                  stroke-dasharray="4 5"
                />
                {/* Active climbed track */}
                <path
                  d={`M ${TRACK_PTS.slice(0, Math.min(step + 1, TRACK_PTS.length)).map((p) => `${p.x} ${p.y}`).join(' L ')}`}
                  fill="none"
                  style="stroke: var(--t-gold)"
                  stroke-width="3"
                  stroke-linecap="round"
                />
                {/* Gate nodes */}
                {TRACK_PTS.map((pt, idx) => {
                  const passed = idx < step || done;
                  const current = idx === step && !done;
                  return (
                    <g>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={current ? 6.5 : 4.5}
                        fill={passed ? 'var(--t-gold)' : current ? '#FFFFFF' : 'rgba(255,255,255,0.25)'}
                        stroke={current ? 'var(--t-gold)' : 'transparent'}
                        stroke-width="2.5"
                      />
                    </g>
                  );
                })}
                {/* Glowing Skier Marker at current position */}
                <g
                  style={{
                    transform: `translate(${markerPt.x}px, ${markerPt.y}px)`,
                    transition: 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <circle cx="0" cy="0" r="12" style="fill: var(--t-gold)" opacity="0.22" />
                  <circle cx="0" cy="0" r="5" fill="#FFFFFF" />
                </g>
              </svg>

              <div class="mt-2 grid grid-cols-4 gap-1 text-center font-data text-[10px]">
                {GATE_LABELS.map((g, idx) => (
                  <span
                    class={
                      idx < step || done
                        ? 'font-bold text-gold'
                        : idx === step
                        ? 'font-bold text-white'
                        : 'text-white/38'
                    }
                  >
                    {g.tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Right 6 Cols: Live Contender Race Bars */}
            <div class="space-y-2.5 border-t border-white/10 pt-4 lg:col-span-6 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
              <div class="mb-2 flex items-center justify-between text-[11px] font-data">
                <span class="font-semibold uppercase tracking-[0.06em] text-white/65">
                  Live Contender Race
                </span>
                <span class="text-white/55">
                  {hasPlayed ? `Leading: ${META[currentLeader.slug].short}` : 'Make your first pick'}
                </span>
              </div>

              {ranked.map((r, i) => {
                const isLead = hasPlayed && i === 0;
                const boost = lastBoost?.[r.slug];
                return (
                  <div key={r.slug} class="space-y-1">
                    <div class="flex items-center justify-between gap-2 text-xs">
                      <span class={`font-semibold ${isLead ? 'text-gold' : 'text-white/82'}`}>
                        {META[r.slug].short}
                        {isLead && (
                          <span class="ml-1.5 rounded-full bg-[var(--t-gold)] px-1.5 py-0.5 font-data text-[9px] font-bold uppercase text-[var(--t-dark)]">
                            #1
                          </span>
                        )}
                      </span>
                      <span class="flex items-center gap-1.5 font-data text-[11px]">
                        {boost ? (
                          <span class="font-bold text-gold animate-pulse">+{boost}</span>
                        ) : null}
                        <span class={isLead ? 'font-bold text-white' : 'text-white/60'}>
                          {hasPlayed ? `${r.pct}%` : '—'}
                        </span>
                      </span>
                    </div>
                    <div class="h-2 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        class="h-full rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                        style={{
                          width: `${hasPlayed ? Math.max(4, r.pct) : 0}%`,
                          backgroundColor: isLead ? 'var(--t-gold)' : 'rgba(255,255,255,0.42)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* PLAYABLE GATE CARDS OR SUMMIT PODIUM RESULT */}
        {!done ? (
          <div class="space-y-4">
            <div class="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p class="font-data text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-ink">
                  {GATE_LABELS[step].tag} · {GATE_LABELS[step].name}
                </p>
                <h4 class="mt-1 font-display text-xl font-bold text-pine sm:text-2xl">
                  {q.title}
                </h4>
              </div>
              <span class="hidden rounded-full bg-glacier px-2.5 py-1 font-data text-[10px] font-semibold text-muted-ink sm:inline-block">
                Keys 1 · 2 · 3
              </span>
            </div>

            <div class="grid gap-3.5 sm:grid-cols-3">
              {q.options.map((opt, idx) => {
                const picked = answers[q.id]?.value === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => choose(q.id, opt.value, opt.scores as Record<ResortSlug, number>)}
                    class={`group press-tactile flex min-h-[126px] cursor-pointer flex-col justify-between rounded-[20px] p-5 text-left transition-all duration-200 ${
                      picked
                        ? 'border border-cobalt bg-cobalt-soft/55 shadow-card'
                        : 'border border-mist/85 bg-snow/70 hover:-translate-y-1 hover:border-cobalt/60 hover:bg-paper hover:shadow-card'
                    }`}
                  >
                    <div class="flex items-start justify-between gap-2">
                      <span class="font-display text-base font-bold leading-snug text-pine transition-colors group-hover:text-cobalt sm:text-lg">
                        {opt.label}
                      </span>
                      <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-paper font-data text-[11px] font-bold text-muted-ink ring-1 ring-mist transition-colors group-hover:bg-cobalt group-hover:text-white group-hover:ring-cobalt">
                        {idx + 1}
                      </span>
                    </div>
                    <p class="mt-3 text-xs leading-relaxed text-muted-ink">{opt.hint}</p>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div class="space-y-5">
            {/* #1 CHAMPION PHOTOGRAPHIC SHOWCASE */}
            <div class="relative overflow-hidden rounded-[24px] bg-pine text-white shadow-float ring-1 ring-inset ring-white/15">
              <img
                src={META[ranked[0].slug].heroImage}
                alt={`${META[ranked[0].slug].name} mountain terrain`}
                class="absolute inset-0 h-full w-full object-cover"
              />
              <div
                class="pointer-events-none absolute inset-0"
                style="background: linear-gradient(120deg, rgba(8,14,20,0.92) 0%, rgba(8,14,20,0.78) 54%, rgba(8,14,20,0.42) 100%);"
                aria-hidden="true"
              />

              <div class="relative z-10 flex flex-col justify-between gap-6 p-6 sm:p-8">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="rounded-full bg-[var(--t-gold)] px-3 py-1 font-data text-[10.5px] font-bold uppercase tracking-[0.06em] text-[var(--t-dark)]">
                      #1 Match · {ranked[0].pct}%
                    </span>
                    <span class="rounded-full border border-white/22 bg-black/35 px-3 py-1 font-data text-[10.5px] font-semibold text-white backdrop-blur-md">
                      Skier Type: {META[ranked[0].slug].archetype}
                    </span>
                  </div>
                  <span class="font-data text-xs font-semibold text-white/80">
                    {META[ranked[0].slug].elevation}
                  </span>
                </div>

                <div class="max-w-xl">
                  <h4 class="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[2.7rem]">
                    {META[ranked[0].slug].name}
                    <span class="ml-2 text-base font-medium text-white/68">
                      {META[ranked[0].slug].state}
                    </span>
                  </h4>
                  <p class="mt-2.5 text-sm leading-relaxed text-white/86 sm:text-base">
                    {META[ranked[0].slug].why}
                  </p>
                  <p class="mt-2.5 text-xs text-gold">
                    <strong>Best first move:</strong> {META[ranked[0].slug].bestMove} · {META[ranked[0].slug].budget}
                  </p>
                </div>

                <div class="flex flex-wrap items-center gap-3">
                  <a
                    href={META[ranked[0].slug].guide}
                    class="group inline-flex min-h-[46px] items-center gap-2.5 rounded-full bg-[var(--t-gold)] py-1.5 pl-5 pr-1.5 text-sm font-semibold text-[var(--t-dark)] active:scale-[0.97]"
                  >
                    <span>Open {META[ranked[0].slug].name} Manual</span>
                    <span class="flex h-8 w-8 items-center justify-center rounded-full bg-black/12 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-[1px]" aria-hidden="true">↗</span>
                  </a>
                  <a
                    href={`/tools/ski-cost-calculator/?dest=${ranked[0].slug}`}
                    class="press-tactile inline-flex min-h-[46px] items-center rounded-full border border-white/24 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-md hover:bg-white/20"
                  >
                    Estimate Cost
                  </a>
                  <button
                    type="button"
                    onClick={handleShare}
                    class="press-tactile inline-flex min-h-[46px] cursor-pointer items-center rounded-full border border-white/24 bg-black/32 px-4 text-xs font-semibold text-white backdrop-blur-md hover:bg-black/48"
                  >
                    {copied ? '✓ Result Copied' : 'Share Challenge'}
                  </button>
                </div>
              </div>
            </div>

            {/* Final Standings (#2, #3, #4) */}
            <div class="grid gap-3 sm:grid-cols-3">
              {ranked.slice(1).map((r, i) => (
                <a
                  key={r.slug}
                  href={META[r.slug].guide}
                  class="group flex flex-col justify-between rounded-2xl border border-mist/85 bg-snow/75 p-4 transition-all hover:border-cobalt hover:bg-paper hover:shadow-card"
                >
                  <div class="flex items-center gap-3">
                    <div class="aspect-square w-12 shrink-0 overflow-hidden rounded-xl bg-glacier">
                      <img src={META[r.slug].heroImage} alt="" class="h-full w-full object-cover" />
                    </div>
                    <div class="min-w-0">
                      <p class="font-data text-[10px] font-bold uppercase text-muted-ink">
                        #{i + 2} · {r.pct}% Match
                      </p>
                      <p class="truncate font-display text-base font-bold text-pine group-hover:text-cobalt">
                        {META[r.slug].name}
                      </p>
                    </div>
                  </div>
                  <p class="mt-2.5 font-data text-[11px] font-medium text-muted-ink">
                    {META[r.slug].budget} · View →
                  </p>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
