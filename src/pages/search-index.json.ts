import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

interface SearchEntry {
  title: string;
  url: string;
  type: 'destination' | 'guide' | 'course' | 'compare' | 'tool' | 'advisory' | 'policy';
  badge: string;
  description: string;
  image?: string;
  reading?: string;
  updated?: string;
  keywords: string[];
  featured?: boolean;
}

const SLUG_KEYWORDS: Record<string, string[]> = {
  'gulmarg-skiing-guide': ['gondola', 'phase 1', 'phase 2', 'apharwat', 'kashmir', 'srinagar', 'tangmarg', 'chain taxi', 'powder', 'iism', 'cost', 'elevation'],
  'auli-skiing-guide': ['uttarakhand', 'joshimath', 'dehradun', 'rishikesh', 'ropeway', 'chairlift', 'gmvn', 'groomed', 'beginner', 'nanda devi'],
  'solang-valley-skiing-guide': ['manali', 'himachal', 'abvimas', 'atal tunnel', 'rohtang', 'weekend', 'sightseeing', 'beginner', 'rental'],
  'kufri-skiing-guide': ['shimla', 'himachal', 'day trip', 'taster', 'budget', 'short trip', 'family', 'beginner'],
  'best-ski-courses-in-india': ['iism', 'abvimas', 'gmvn', 'govt', 'government', 'institute', 'course', 'certification', 'private operator', 'coaching', 'fees'],
  'beginner-skiing-course-in-gulmarg': ['iism', 'kashmir', 'course', '7 day', '14 day', 'coaching', 'first timer', 'instructor', 'certificate', 'fees'],
  'gulmarg-vs-auli-for-beginners': ['compare', 'comparison', 'which is better', 'auli vs gulmarg', 'beginner', 'cost', 'snow', 'transfer', 'drive'],
  'best-ski-resorts-in-india': ['top resorts', 'best place', 'where to ski', 'compare', 'gulmarg', 'auli', 'solang', 'kufri', 'quiz', 'summit run'],
  'best-time-to-visit-gulmarg-for-skiing': ['month', 'snowfall', 'january', 'february', 'march', 'december', 'season', 'powder', 'window', 'weather'],
  'skiing-cost-india': ['budget', 'price', 'inr', 'rupees', 'expensive', 'cheap', 'lift pass', 'hotel', 'rental', 'cab', 'taxi', '6 day', 'total cost'],
  'what-to-wear-for-skiing': ['clothes', 'clothing', 'layering', 'zero cotton', 'thermal', 'merino', 'fleece', 'jacket', 'gloves', 'socks', 'goggles', 'packing'],
  'skiing-equipment-beginners': ['gear', 'rental', 'rent', 'boots', 'skis', 'poles', 'helmet', 'goggles', 'buy vs rent', 'bindings'],
  'how-to-learn-skiing-in-india': ['start', 'roadmap', 'first trip', 'beginner', 'steps', 'how to start', 'plan'],
  'how-long-to-learn-skiing': ['days', 'duration', 'progress', 'timeline', 'snowplow', 'parallel', 'greens', 'blues'],
  'is-skiing-difficult': ['hard', 'easy', 'fitness', 'stamina', 'learning curve', 'beginner', 'fall'],
  'is-skiing-safe': ['safety', 'injury', 'helmet', 'risk', 'insurance', 'avalanche', 'altitude', 'ams', 'doctor'],
  'common-skiing-mistakes': ['errors', 'tips', 'rookie', 'beginner', 'cotton', 'leaning back', 'avoid'],
  'skiing-vs-snowboarding': ['snowboard', 'compare', 'which is easier', 'beginner', 'board', 'skis'],
  'best-age-to-learn-skiing': ['kids', 'children', 'age', 'family', 'junior', 'senior', 'too old'],
  'can-adults-learn-skiing': ['adults', '30s', '40s', '50s', 'fitness', 'too late', 'older'],
};

const PILLAR_BADGE: Record<string, string> = {
  destination: 'Destination',
  guide: 'Guide',
  course: 'Course',
  compare: 'Compare',
  'field-report': 'Field Report',
};

const SYNONYMS: Record<string, string[]> = {
  budget: ['cost', 'price', 'inr', 'rupees', 'expense', 'calculator', 'cheap'],
  cost: ['budget', 'price', 'inr', 'rupees', 'fees', 'calculator'],
  clothes: ['wear', 'layering', 'cotton', 'thermal', 'jacket', 'packing'],
  cotton: ['layering', 'wear', 'thermal', 'socks', 'packing'],
  layering: ['wear', 'clothes', 'thermal', 'packing', 'merino', 'fleece'],
  packing: ['checklist', 'wear', 'layering', 'gear', 'clothes'],
  gear: ['equipment', 'rental', 'boots', 'helmet', 'goggles', 'packing'],
  govt: ['government', 'iism', 'abvimas', 'gmvn', 'institute', 'course'],
  iism: ['gulmarg', 'course', 'government', 'institute', 'batch'],
  abvimas: ['solang', 'manali', 'course', 'government', 'institute'],
  gmvn: ['auli', 'course', 'government', 'institute', 'ropeway'],
  gondola: ['gulmarg', 'phase 1', 'phase 2', 'apharwat', 'lift'],
  snowfall: ['season', 'month', 'january', 'february', 'window', 'conditions'],
  quiz: ['game', 'summit run', 'finder', 'matcher', 'which resort'],
  game: ['summit run', 'quiz', 'finder', 'matcher'],
  safety: ['safe', 'injury', 'helmet', 'risk', 'avalanche', 'altitude'],
  beginner: ['first time', 'learn', 'easy', 'start', 'auli', 'course'],
};

export const GET: APIRoute = async () => {
  const guides = await getCollection('guides');
  const destinations = await getCollection('destinations');
  const conditions = await getCollection('conditions');

  const items: SearchEntry[] = [
    ...guides.map(({ data }) => {
      const normalizedType =
        data.pillar === 'field-report' ? 'guide' : data.pillar;
      return {
        title: data.title,
        url: `/${data.slug}/`,
        type: normalizedType,
        badge: PILLAR_BADGE[data.pillar] ?? 'Guide',
        description: data.description,
        image: data.heroImage,
        reading: `${data.readingMinutes} min read`,
        updated: data.updatedAt,
        featured: data.featured,
        keywords: [
          ...data.destinations,
          data.topic,
          ...(SLUG_KEYWORDS[data.slug] ?? []),
        ],
      };
    }),
    ...destinations.map(({ data }) => ({
      title: `${data.name} — ${data.state}`,
      url: `/destinations/#${data.slug}`,
      type: 'destination' as const,
      badge: 'Ski Hub',
      description: `${data.elevationBaseM.toLocaleString('en-IN')}–${data.elevationTopM.toLocaleString('en-IN')} m · Est. ₹${data.avgBudget6DayInr.toLocaleString('en-IN')} (6-day) · ${data.bestWindow}. ${data.tagline}`,
      image: data.heroImage,
      updated: data.lastVerified,
      featured: data.snowReliability >= 4,
      keywords: [
        data.slug,
        data.name.toLowerCase(),
        data.state.toLowerCase(),
        data.region.toLowerCase(),
        data.govtInstitute?.toLowerCase() ?? '',
        'hub',
        'destination',
        'elevation',
        'lift',
      ].filter(Boolean),
    })),
    {
      title: 'Indian Ski Trip Cost Calculator',
      url: '/tools/ski-cost-calculator/',
      type: 'tool',
      badge: 'Tool',
      description: 'Estimate your real 3–10 day ground budget in INR across Gulmarg, Auli, Solang Valley, and Kufri with shared cab splits and coaching tiers.',
      keywords: ['calculator', 'cost', 'budget', 'inr', 'rupees', 'cab', 'hotel', 'price', 'estimator', 'plan trip'],
      featured: true,
    },
    {
      title: 'Smart Ski Layering & Packing Checklist',
      url: '/tools/packing-checklist/',
      type: 'tool',
      badge: 'Tool',
      description: 'Browser-saved 3-layer winter checklist tuned by month (Dec–Mar) with hide-rentable toggle, print view, and WhatsApp export.',
      keywords: ['packing', 'checklist', 'list', 'layering', 'clothes', 'zero cotton', 'whatsapp', 'rental', 'gear'],
      featured: true,
    },
    {
      title: 'Summit Run: Ski Hub Matcher',
      url: '/tools/resort-finder/',
      type: 'tool',
      badge: 'Mini-Game',
      description: 'Clear 4 mountain checkpoints to watch Gulmarg, Auli, Solang Valley, and Kufri race live and unlock your skier archetype.',
      keywords: ['summit run', 'quiz', 'game', 'finder', 'matcher', 'which resort', 'beginner', 'best hub'],
      featured: true,
    },
    {
      title: 'Compare Resorts & Institutes Matrix',
      url: '/compare/',
      type: 'compare',
      badge: 'Compare',
      description: 'Sort Gulmarg, Auli, Solang Valley, and Kufri side by side on beginner fit, 6-day INR budget, snow score, and honest trade-offs.',
      keywords: ['compare', 'matrix', 'table', 'sort', 'filter', 'iism', 'gmvn', 'abvimas', 'private', 'operators', 'olixora'],
      featured: true,
    },
    {
      title: 'Conditions & Seasonal Advisories Board',
      url: '/conditions/',
      type: 'advisory',
      badge: 'Advisory',
      description: `${conditions.length} active winter advisories covering snowpack buildup, Gulmarg Gondola wind-holds, Tangmarg chain-taxis, and IISM batch windows.`,
      keywords: [
        'conditions',
        'advisory',
        'alerts',
        'live',
        'snowpack',
        'weather',
        'gondola',
        'chain taxi',
        'road',
        'iism',
        ...conditions.map((c) => c.data.destination.toLowerCase()),
      ],
      featured: true,
    },
    {
      title: 'All Field Manuals Index',
      url: '/guides/',
      type: 'guide',
      badge: 'Directory',
      description: `Browse and filter all ${guides.length} Himalayan skiing field manuals by destination, course, comparison, or essential guide.`,
      keywords: ['all guides', 'manuals', 'directory', 'index', 'browse'],
    },
    {
      title: 'Planning Tools Suite',
      url: '/tools/',
      type: 'tool',
      badge: 'Tools Hub',
      description: 'Four lightweight planning utilities: INR Cost Calculator, Packing Checklist, Summit Run game, and Compare Matrix.',
      keywords: ['tools', 'utilities', 'planner', 'whatsapp'],
    },
    {
      title: 'About Travinfo & Editorial Methodology',
      url: '/about/',
      type: 'policy',
      badge: 'About',
      description: 'Who runs Travinfo, how desk-researched and field-tested baselines are verified, and our expansion roadmap.',
      keywords: ['about', 'methodology', 'desk', 'giridih', 'jharkhand', 'confidence', 'roadmap'],
    },
    {
      title: 'Contact Travinfo Field Desk',
      url: '/contact/',
      type: 'policy',
      badge: 'Desk',
      description: 'Send rate sheet updates, guide corrections, safety tips, or partnership queries to support@travinfo.fun.',
      keywords: ['contact', 'email', 'support', 'correction', 'submit', 'desk'],
    },
    {
      title: 'Editorial & Affiliate Disclosure Policy',
      url: '/editorial-policy/',
      type: 'policy',
      badge: 'Policy',
      description: 'How Travinfo maintains independence, labels commercial referral links with rel="sponsored", and enforces trade-off disclosures.',
      keywords: ['editorial', 'affiliate', 'sponsored', 'disclosure', 'olixora', 'independence', 'policy'],
    },
    {
      title: 'Privacy Policy',
      url: '/privacy-policy/',
      type: 'policy',
      badge: 'Policy',
      description: 'Plain-English privacy policy covering localStorage checklists, optional Winter Brief signups, and cookieless analytics.',
      keywords: ['privacy', 'data', 'cookies', 'localstorage', 'unsubscribe', 'policy'],
    },
    {
      title: 'Terms of Service & Adventure Liability',
      url: '/terms/',
      type: 'policy',
      badge: 'Policy',
      description: 'Informational-use terms, third-party booking disclaimers, inherent mountain sports risks, and governing law.',
      keywords: ['terms', 'liability', 'waiver', 'risk', 'legal', 'policy'],
    },
  ];

  return new Response(
    JSON.stringify({
      generatedAt: new Date().toISOString().slice(0, 10),
      counts: {
        total: items.length,
        guides: guides.length,
        destinations: destinations.length,
        advisories: conditions.length,
      },
      synonyms: SYNONYMS,
      items,
    }),
    {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    }
  );
};
