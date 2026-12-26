import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

export const GET: APIRoute = async () => {
  const guides = await getCollection('guides');
  const destinations = await getCollection('destinations');
  const conditions = await getCollection('conditions');

  const lines = [
    '# Travinfo Field Manual',
    '',
    '> Independent Himalayan skiing & adventure field manual for India — verified baselines, honest trade-offs, interactive calculators, and seasonal conditions.',
    '',
    '## Core Hubs & Tools',
    '- [Destinations Hub](https://travinfo.fun/destinations/): Elevation profiles, budgets, pros, cons, and Skip-If verdicts for Gulmarg, Auli, Solang Valley, and Kufri.',
    '- [Compare Matrix](https://travinfo.fun/compare/): Filterable comparison of resorts and official vs private ski institutes.',
    '- [Ski Cost Calculator](https://travinfo.fun/tools/ski-cost-calculator/): Interactive INR budget builder with shared cab splits and coaching tiers.',
    '- [Smart Packing Checklist](https://travinfo.fun/tools/packing-checklist/): Month-tuned 3-layer winter checklist.',
    '- [Summit Run Ski Hub Matcher](https://travinfo.fun/tools/resort-finder/): Gamified 4-gate destination matcher.',
    '- [Conditions & Advisories](https://travinfo.fun/conditions/): Seasonal snowpack, Gondola rules, and IISM registration notes.',
    '- [Editorial & Affiliate Policy](https://travinfo.fun/editorial-policy/): Independence standards and rel="sponsored" referral disclosures.',
    '',
    '## Destination Baselines',
    ...destinations.map(
      ({ data }) =>
        `- [${data.name} (${data.state})](https://travinfo.fun/${data.guideSlug}/): ${data.elevationBaseM}m–${data.elevationTopM}m | Best: ${data.bestWindow} | Est. 6-day ground budget: ₹${data.avgBudget6DayInr.toLocaleString('en-IN')} | Skip if: ${data.skipIf}`
    ),
    '',
    '## Field Manuals & Guides',
    ...guides.map(
      ({ data }) =>
        `- [${data.title}](https://travinfo.fun/${data.slug}/): ${data.quickAnswer.summary} (Checked: ${data.lastFieldVerified})`
    ),
    '',
    '## Active Seasonal Advisories',
    ...conditions.map(
      ({ data }) => `- [${data.destination} — ${data.title}](https://travinfo.fun/conditions/): Status=${data.status} | ${data.summary} (Checked: ${data.checkedAt})`
    ),
    '',
    '## Sitemaps',
    '- [Sitemap Index](https://travinfo.fun/sitemap-index.xml)',
    '- [RSS Feed](https://travinfo.fun/rss.xml)',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
