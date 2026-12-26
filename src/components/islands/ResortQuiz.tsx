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
    <div class="rounded-2xl border border-mist bg-paper p-5 shadow-xs sm:p-7">
      <div class="mb-5 flex items-center justify-between gap-2 border-b border-mist pb-4">
        <div>
          <p class="font-data text-[11px] font-semibold uppercase tracking-wider text-flare">4-Click Finder Quiz</p>
          <h3 class="font-display text-2xl font-bold text-pine">Where Should You Learn Skiing in India?</h3>
        </div>
        {step > 0 && (
          <button
            type="button"
            onClick={reset}
            class="min-h-[38px] rounded-lg border border-mist bg-snow px-3 text-xs font-semibold text-slate-ink hover:bg-glacier"
          >
            Start Over
          </button>
        )}
      </div>

      {!done ? (
        <div>
          <div class="mb-5 flex items-center gap-2">
            {quizConfig.questions.map((item, idx) => (
              <div
                key={item.id}
                class={`h-1.5 flex-1 rounded-full transition-colors ${
                  idx < step ? 'bg-moss' : idx === step ? 'bg-cobalt' : 'bg-mist'
                }`}
              />
            ))}
          </div>

          <p class="font-data text-xs font-semibold uppercase tracking-wider text-muted-ink">
            Question {step + 1} of {totalSteps}
          </p>
          <h4 class="mt-1 font-display text-xl font-bold text-pine">{q.title}</h4>

          <div class="mt-4 grid gap-3 sm:grid-cols-3">
            {q.options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => choose(q.id, opt.scores as Record<string, number>)}
                class="flex min-h-[92px] flex-col justify-between rounded-xl border border-mist bg-snow p-4 text-left transition-all hover:-translate-y-0.5 hover:border-cobalt hover:bg-cobalt-soft/50"
              >
                <span class="font-display text-base font-bold text-pine">{opt.label}</span>
                <span class="mt-2 text-xs text-muted-ink">{opt.hint}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div class="space-y-4">
          <div class="rounded-2xl border-2 border-cobalt bg-cobalt-soft/50 p-5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="rounded-full bg-cobalt px-3 py-1 font-data text-[11px] font-bold uppercase text-white">
                #1 Best Match
              </span>
              <span class="font-data text-xs font-semibold text-pine">
                Match Score: {ranked[0].score} / {totalSteps * 5}
              </span>
            </div>
            <h4 class="mt-3 font-display text-3xl font-extrabold text-pine">
              {META[ranked[0].slug].name}{' '}
              <span class="text-base font-medium text-muted-ink">({META[ranked[0].slug].state})</span>
            </h4>
            <p class="mt-2 text-sm leading-relaxed text-slate-ink">{META[ranked[0].slug].why}</p>
            <p class="mt-2 font-data text-xs font-semibold text-moss">Typical ground budget: {META[ranked[0].slug].budget}</p>

            <div class="mt-4 flex flex-wrap gap-2">
              <a
                href={META[ranked[0].slug].guide}
                class="inline-flex min-h-[42px] items-center rounded-xl bg-cobalt px-4 text-sm font-semibold text-white hover:bg-cobalt-dark"
              >
                Read {META[ranked[0].slug].name} Manual →
              </a>
              <a
                href={`/tools/ski-cost-calculator/?dest=${ranked[0].slug}`}
                class="inline-flex min-h-[42px] items-center rounded-xl border border-cobalt/30 bg-paper px-4 text-sm font-semibold text-cobalt hover:bg-glacier"
              >
                Estimate Exact Cost
              </a>
            </div>
          </div>

          <div class="flex flex-col justify-between gap-3 rounded-xl border border-mist bg-snow p-4 sm:flex-row sm:items-center">
            <div>
              <p class="font-data text-[11px] font-semibold uppercase tracking-wider text-muted-ink">#2 Runner-Up</p>
              <p class="font-display text-lg font-bold text-pine">
                {META[ranked[1].slug].name} <span class="text-xs font-normal text-muted-ink">({META[ranked[1].slug].budget})</span>
              </p>
              <p class="text-xs text-slate-ink">{META[ranked[1].slug].why}</p>
            </div>
            <a
              href={META[ranked[1].slug].guide}
              class="shrink-0 rounded-lg border border-mist bg-paper px-3.5 py-2 text-xs font-semibold text-pine hover:border-cobalt hover:text-cobalt"
            >
              View Guide →
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
