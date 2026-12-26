import { useState } from 'preact/hooks';
import quizConfig from '@/data/quiz-weights.json';

type ResortSlug = 'gulmarg' | 'auli' | 'solang' | 'kufri';

const META: Record<ResortSlug, { name: string; state: string; guide: string; budget: string; why: string }> = {
  gulmarg: {
    name: 'Gulmarg',
    state: 'Jammu & Kashmir',
    guide: '/gulmarg-skiing-guide/',
    budget: '~₹36,000 / 6 days',
    why: 'Deepest natural powder, fastest airport-to-slope transfer (Srinagar), Gondola vertical to 3,980 m, and IISM courses.',
  },
  auli: {
    name: 'Auli',
    state: 'Uttarakhand',
    guide: '/auli-skiing-guide/',
    budget: '~₹27,000 / 6 days',
    why: 'Calm, groomed beginner meadows with Nanda Devi views — arguably India’s least intimidating first-week learning hill.',
  },
  solang: {
    name: 'Solang Valley',
    state: 'Himachal Pradesh',
    guide: '/solang-valley-skiing-guide/',
    budget: '~₹22,000 / 6 days',
    why: 'Great for mixed groups pairing short ski sessions with Manali stays, cafés, and ABVIMAS certified courses.',
  },
  kufri: {
    name: 'Kufri',
    state: 'Himachal Pradesh',
    guide: '/kufri-skiing-guide/',
    budget: '~₹16,000 / short trip',
    why: 'Lowest-cost 1-day snow taster near Shimla — ideal for families wanting an easy introduction without multi-day commitment.',
  },
};

export default function ResortQuiz() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Record<string, number>>>({});

  const totalSteps = quizConfig.questions.length;
  const done = step >= totalSteps;

  const choose = (qid: string, scores: Record<string, number>) => {
    setAnswers((prev) => ({ ...prev, [qid]: scores }));
    setStep((s) => s + 1);
  };

  const reset = () => {
    setAnswers({});
    setStep(0);
  };

  const ranked = (Object.keys(META) as ResortSlug[])
    .map((slug) => ({
      slug,
      score: Object.values(answers).reduce((sum, map) => sum + (map[slug] || 0), 0),
    }))
    .sort((a, b) => b.score - a.score);

  const q = quizConfig.questions[step];

  return (
    <div class="rounded-[24px] border border-mist/85 bg-paper/92 p-5 shadow-card backdrop-blur-xl sm:p-7">
      <div class="mb-6 flex items-center justify-between gap-3 border-b border-mist/80 pb-4">
        <div>
          <p class="font-data text-[11px] font-semibold uppercase tracking-[0.06em] text-cobalt">4-Click Finder Quiz</p>
          <h3 class="mt-0.5 font-display text-2xl font-bold text-pine">Where Should You Learn Skiing in India?</h3>
        </div>
        {step > 0 && (
          <button
            type="button"
            onClick={reset}
            class="press-tactile min-h-[38px] cursor-pointer rounded-full border border-mist bg-snow px-4 text-xs font-semibold text-slate-ink hover:border-ridge hover:bg-glacier"
          >
            Start Over
          </button>
        )}
      </div>

      {!done ? (
        <div>
          <div class="mb-6 flex items-center gap-1.5">
            {quizConfig.questions.map((item, idx) => (
              <div
                key={item.id}
                class={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                  idx < step ? 'bg-cobalt' : idx === step ? 'bg-cobalt/55' : 'bg-mist/80'
                }`}
              />
            ))}
          </div>

          <p class="font-data text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-ink">
            Question {step + 1} of {totalSteps}
          </p>
          <h4 class="mt-1 font-display text-xl font-bold text-pine sm:text-2xl">{q.title}</h4>

          <div class="mt-5 grid gap-3 sm:grid-cols-3">
            {q.options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => choose(q.id, opt.scores as Record<string, number>)}
                class="tool-tray press-tactile flex min-h-[108px] cursor-pointer flex-col justify-between rounded-2xl p-5 text-left transition-all hover:-translate-y-0.5 hover:bg-paper hover:shadow-card"
              >
                <span class="font-display text-base font-bold text-pine">{opt.label}</span>
                <span class="mt-2 text-xs leading-relaxed text-muted-ink">{opt.hint}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div class="space-y-4">
          <div class="topo-dark rounded-[20px] p-6 text-white shadow-float ring-1 ring-inset ring-white/12 sm:p-7">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="rounded-full border border-white/18 bg-white/12 px-3 py-1 font-data text-[11px] font-semibold uppercase text-gold">
                #1 Best Match
              </span>
              <span class="font-data text-xs font-semibold text-white/75">
                Match Score: {ranked[0].score} / {totalSteps * 5}
              </span>
            </div>
            <h4 class="mt-4 font-display text-3xl font-bold text-white sm:text-4xl">
              {META[ranked[0].slug].name}{' '}
              <span class="text-base font-medium text-white/60">({META[ranked[0].slug].state})</span>
            </h4>
            <p class="mt-2 max-w-[58ch] text-sm leading-relaxed text-white/82">{META[ranked[0].slug].why}</p>
            <p class="mt-2.5 font-data text-xs font-semibold text-gold">Typical ground budget: {META[ranked[0].slug].budget}</p>

            <div class="mt-5 flex flex-wrap gap-2.5">
              <a
                href={META[ranked[0].slug].guide}
                class="btn-glow press-tactile inline-flex min-h-[44px] items-center rounded-full px-5 text-sm font-semibold"
              >
                Read {META[ranked[0].slug].name} Manual →
              </a>
              <a
                href={`/tools/ski-cost-calculator/?dest=${ranked[0].slug}`}
                class="press-tactile inline-flex min-h-[44px] items-center rounded-full border border-white/22 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-md hover:bg-white/20"
              >
                Estimate Exact Cost
              </a>
            </div>
          </div>

          <div class="flex flex-col justify-between gap-3 rounded-2xl border border-mist/80 bg-snow/75 p-4 sm:flex-row sm:items-center sm:p-5">
            <div>
              <p class="font-data text-[10px] font-semibold uppercase tracking-[0.06em] text-muted-ink">#2 Runner-Up</p>
              <p class="font-display text-lg font-bold text-pine">
                {META[ranked[1].slug].name} <span class="text-xs font-normal text-muted-ink">({META[ranked[1].slug].budget})</span>
              </p>
              <p class="mt-0.5 text-xs text-slate-ink">{META[ranked[1].slug].why}</p>
            </div>
            <a
              href={META[ranked[1].slug].guide}
              class="press-tactile shrink-0 rounded-full border border-mist bg-paper px-4 py-2 text-xs font-semibold text-pine hover:border-cobalt hover:text-cobalt"
            >
              View Guide →
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
