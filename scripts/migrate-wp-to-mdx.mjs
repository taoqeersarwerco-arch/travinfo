import fs from 'node:fs/promises';
import path from 'node:path';

const BACKUP_DIR = path.resolve('wp-backup');
const OUT_DIR = path.resolve('src/content/guides');

const MERGE_MAP = {
  'winter-ski-course-gulmarg': 'beginner-skiing-course-in-gulmarg',
  'best-places-to-learn-skiing-in-india': 'best-ski-resorts-in-india',
};

const PILLAR_MAP = {
  'gulmarg-skiing-guide': 'destination',
  'auli-skiing-guide': 'destination',
  'solang-valley-skiing-guide': 'destination',
  'kufri-skiing-guide': 'destination',
  'gulmarg-vs-auli-for-beginners': 'compare',
  'skiing-vs-snowboarding': 'compare',
  'beginner-skiing-course-in-gulmarg': 'course',
  'best-ski-courses-in-india': 'course',
};

const TOOL_EMBED_MAP = {
  'skiing-cost-india': 'cost-calculator',
  'what-to-wear-for-skiing': 'packing-checklist',
  'gulmarg-vs-auli-for-beginners': 'compare-matrix',
  'best-ski-resorts-in-india': 'resort-quiz',
  'best-time-to-visit-gulmarg-for-skiing': 'season-heatmap',
};

const PROS_CONS = {
  'gulmarg-skiing-guide': {
    pros: ['Deepest natural powder snow in India (mid-Jan to late Feb)', 'Short ~2–2.5 hr road transfer from Srinagar Airport (SXR)', 'Full vertical progression from nursery bowls to 3,980 m'],
    cons: ['Highest lodging & lift costs among Indian ski resorts', 'Gondola queues & high-wind Phase 2 holds are common', 'Mandatory Tangmarg–Gulmarg chained taxis during heavy snow'],
  },
  'auli-skiing-guide': {
    pros: ['Wide, groomed, calm slopes — easiest first-week progression', 'Typically 20–30% lower ground spend than peak Gulmarg', 'Direct Nanda Devi views from beginner meadows'],
    cons: ['8–10 hr mountain road drive from Dehradun/Rishikesh', 'Smaller après-ski town and fewer advanced runs', 'Snowpack softens faster in warm early-March weeks'],
  },
  'solang-valley-skiing-guide': {
    pros: ['Easy Manali base with plentiful budget stays & cafés', 'Home to subsidized ABVIMAS winter courses', 'Works well for mixed skier & non-skier groups'],
    cons: ['Heavy weekend sightseeing traffic jams the valley', 'Shorter commercial runs than Gulmarg or Auli', 'Less consistent powder outside Jan–mid-Feb'],
  },
  'kufri-skiing-guide': {
    pros: ['Lowest entry cost and simplest weekend access via Shimla', 'Gentle beginner taster lanes suitable for kids/families', 'Full hotel & dining backup in Shimla'],
    cons: ['Not a multi-day alpine resort — short 100–300 m runs', 'Least reliable snowfall among India’s four ski hubs', 'Frequent mule/crowd traffic and rental touting'],
  },
  'gulmarg-vs-auli-for-beginners': {
    pros: ['Clear head-to-head breakdown of terrain, transit & INR costs', 'Pairs directly with our live resort comparison matrix'],
    cons: ['Early-December cover is unpredictable in both valleys', 'Peak holiday weeks distort normal pricing by 15–35%'],
  },
  'skiing-vs-snowboarding': {
    pros: ['Honest day-1-to-day-5 learning curve comparison', 'Accounts for rental availability differences in India'],
    cons: ['Indian beginner rentals still skew heavily toward skis over boards', 'Wrist/tailbone falls are steeper in the first 48 hrs of boarding'],
  },
  'beginner-skiing-course-in-gulmarg': {
    pros: ['Combines 6-day private syllabus + official IISM batch context', 'Clear checklists for gear sizing and winter flight buffers'],
    cons: ['Private courses cost significantly more than subsidized IISM seats', 'Weather holds can compress on-snow practice days'],
  },
  'best-ski-courses-in-india': {
    pros: ['Compares government institutes (IISM/ABVIMAS/GMVN) with private schools', 'Transparent booking lead-time expectations (months vs weeks)'],
    cons: ['Government batches fill rapidly and require early applications', 'Private course quality varies widely without verifying instructor credentials'],
  },
  'best-ski-resorts-in-india': {
    pros: ['Consolidated hub removing duplicate overlap across India resort guides', 'Directly embeds the 4-click Resort Finder Quiz'],
    cons: ['No single Indian resort matches European lift density or snowmaking scale'],
  },
  'best-age-to-learn-skiing': {
    pros: ['Breaks down realistic learning goals across kids, teens, adults & 50+ seniors', 'Highlights lower-impact Indian nursery slopes suitable for first-timers'],
    cons: ['Children under 6 need dedicated instructors & properly fitted mini boots (limited stock in India)'],
  },
  'best-time-to-visit-gulmarg-for-skiing': {
    pros: ['Pinpoints the mid-Jan to late-Feb golden powder window', 'Explains March spring skiing vs early-December thin cover trade-offs'],
    cons: ['Snowfall timing shifts by 1–3 weeks every season — always check 72-hr forecasts'],
  },
  'can-adults-learn-skiing': {
    pros: ['Practical fitness & mindset roadmap tailored for late-starting adults', 'Prioritizes balance, injury prevention, and realistic Day-1 expectations'],
    cons: ['Sore quads and fear of speed typically take longer to settle than for teenagers'],
  },
  'common-skiing-mistakes': {
    pros: ['Identifies the 10 most frequent beginner stance, gear & pacing errors', 'Pairs each mistake with an immediate on-slope fix'],
    cons: ['Reading fixes won’t replace 2–3 days of live visual coaching on the snow'],
  },
  'how-long-to-learn-skiing': {
    pros: ['Visual Day 1–7 progression chart showing realistic milestones', 'Separates snowplough control from confident blue-run parallel turns'],
    cons: ['Crowded lifts, poor boot fit, or skipping rest days stretch the timeline noticeably'],
  },
  'how-to-learn-skiing-in-india': {
    pros: ['Step-by-step first-timer roadmap from choosing a resort to Day-1 lessons', 'Covers both government institutes (IISM/ABVIMAS) and private schools'],
    cons: ['Peak-window bookings require planning months ahead for subsidized batches'],
  },
  'is-skiing-difficult': {
    pros: ['Honest look at the Day 1–2 learning hump without sugarcoating', 'Explains why gentle nursery slopes lower frustration rapidly'],
    cons: ['First two sessions feel awkward and physically tiring for almost everyone'],
  },
  'is-skiing-safe': {
    pros: ['Practical breakdown of beginner collision, knee, and altitude risks', 'Emphasizes helmets, properly set bindings, and staying inside patrolled boundaries'],
    cons: ['Backcountry/Phase 2 terrain introduces serious avalanche hazards requiring certified guides'],
  },
  'skiing-cost-india': {
    pros: ['Full itemized INR cost categories fed by our live Ski Cost Calculator', 'Shows how group cab splits and govt. courses drop total spend sharply'],
    cons: ['Holiday-week hotels and walk-in rentals routinely surge 15–35% above baseline'],
  },
  'skiing-equipment-beginners': {
    pros: ['Plain-English guide to boots, bindings, skis, poles & helmet fit', 'Helps first-timers spot worn rental gear before leaving the shop'],
    cons: ['Performance/modern boot sizes can sell out quickly during peak Feb weeks'],
  },
  'what-to-wear-for-skiing': {
    pros: ['Zero-cotton 3-layer rule paired with interactive browser-saved Packing Checklist', 'Distinguishes what to carry yourself vs what to rent locally'],
    cons: ['Buying full alpine outerwear for a single trip rarely beats local rentals on cost'],
  },
};

const QUICK_ANSWERS = {
  'gulmarg-skiing-guide': {
    summary: 'India’s deepest-snow ski resort (2,650 m–3,980 m), served by the Gulmarg Gondola and host to IISM’s subsidized government courses.',
    budgetInr: '₹32,000–₹45,000 (6 days)',
    bestWindow: 'Mid-Jan to Late Feb',
    difficulty: 'All levels (nursery → expert)',
    skipIf: 'You want the lowest budget or zero Gondola queue risk — pick Auli or Solang instead.',
  },
  'auli-skiing-guide': {
    summary: 'Wide, groomed, calm beginner meadows in Uttarakhand (2,519 m–3,050 m) with Nanda Devi views and lower costs than Gulmarg.',
    budgetInr: '₹23,000–₹32,000 (6 days)',
    bestWindow: 'Mid-Jan to Late Feb',
    difficulty: 'Beginner to lower-intermediate',
    skipIf: 'You cannot spare a full 8–10 hr mountain road transfer from Dehradun/Rishikesh.',
  },
  'solang-valley-skiing-guide': {
    summary: 'Manali’s accessible hub for short beginner taster runs and ABVIMAS government courses — best for mixed groups.',
    budgetInr: '₹18,000–₹26,000 (6 days)',
    bestWindow: 'Jan to Mid-Feb',
    difficulty: 'Beginner taster',
    skipIf: 'You want crowd-free slopes and deep multi-day natural powder.',
  },
  'kufri-skiing-guide': {
    summary: 'Gentle Mahasu Peak taster slopes 16 km from Shimla — ideal for a 1-day family snow introduction, not a full-week ski trip.',
    budgetInr: '₹12,000–₹19,000 (short trip)',
    bestWindow: 'Mid-Jan to Early Feb',
    difficulty: 'First-hour taster',
    skipIf: 'You want structured 5–6 day progression toward parallel turns.',
  },
  'beginner-skiing-course-in-gulmarg': {
    summary: 'Structured 6-day private beginner courses vs. 14-day subsidized IISM batches on Gulmarg’s nursery bowls.',
    budgetInr: '₹8,000–₹42,000 (course dependent)',
    bestWindow: 'Mid-Jan to Late Feb',
    difficulty: 'Absolute beginner',
    skipIf: 'You haven’t confirmed winter flight buffers or gear-sizing fit before paying.',
  },
  'best-ski-courses-in-india': {
    summary: 'Compare subsidized government institutes (IISM, ABVIMAS, GMVN) against flexible private ski schools across India.',
    budgetInr: '₹7,000–₹45,000',
    bestWindow: 'Jan to Feb',
    difficulty: 'Beginner to advanced',
    skipIf: 'You only want a 1-hour snow slide photo op rather than formal coaching.',
  },
  'best-ski-resorts-in-india': {
    summary: 'Head-to-head breakdown of India’s four ski hubs: Gulmarg (snow & vertical), Auli (calm learning), Solang (access), and Kufri (tasters).',
    budgetInr: '₹12,000–₹45,000',
    bestWindow: 'Mid-Jan to Late Feb',
    difficulty: 'Varies by resort',
    skipIf: 'You haven’t matched your travel month and budget ceiling first — try the Finder Quiz below.',
  },
  'gulmarg-vs-auli-for-beginners': {
    summary: 'Pick Auli for calmer groomed learning slopes and lower spend; pick Gulmarg for superior snow depth, Gondola scale, and shorter airport transfer.',
    budgetInr: 'Auli ~₹27k vs Gulmarg ~₹36k',
    bestWindow: 'Mid-Jan to Late Feb',
    difficulty: 'First-time learners',
    skipIf: 'You’re traveling before Jan 10 when early snow cover is still patchy in both valleys.',
  },
  'skiing-cost-india': {
    summary: 'Expect ₹22,000–₹40,000 per person for a realistic 6-day Indian ski trip (excluding flights), heavily driven by lodging tier and coaching type.',
    budgetInr: '₹16,000–₹45,000',
    bestWindow: 'Book early for Jan–Feb savings',
    difficulty: 'Budget planning',
    skipIf: 'You rely on holiday-week walk-in rates — use the live Cost Calculator below first.',
  },
  'what-to-wear-for-skiing': {
    summary: 'Use the 3-layer rule (wicking merino/synthetic base + insulated mid + waterproof ≥10k shell). Never wear cotton jeans, hoodies, or knit gloves.',
    bestWindow: 'All winter sessions',
    difficulty: 'Zero prior gear required',
    skipIf: 'You plan to buy expensive alpine jackets for a single trip — rent outer shells locally.',
  },
};

function decodeHtml(str = '') {
  return str
    .replace(/&#8217;/g, '’')
    .replace(/&#8216;/g, '‘')
    .replace(/&#8220;/g, '“')
    .replace(/&#8221;/g, '”')
    .replace(/&#8211;/g, '–')
    .replace(/&#8212;/g, '—')
    .replace(/&#038;|&amp;/g, '&')
    .replace(/&#8377;/g, '₹')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"');
}

function stripTags(html = '') {
  return decodeHtml(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function detectDestinations(slug, text) {
  const found = new Set();
  const hay = `${slug} ${text}`.toLowerCase();
  if (hay.includes('gulmarg')) found.add('gulmarg');
  if (hay.includes('auli')) found.add('auli');
  if (hay.includes('solang') || hay.includes('manali')) found.add('solang');
  if (hay.includes('kufri') || hay.includes('shimla')) found.add('kufri');
  return [...found];
}

function extractFaqs(html = '') {
  const faqs = [];
  const jsonLdMatches = html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi);
  for (const m of jsonLdMatches) {
    try {
      const parsed = JSON.parse(m[1]);
      const nodes = parsed['@graph'] ? parsed['@graph'] : [parsed];
      for (const n of nodes) {
        if (n['@type'] === 'FAQPage' && Array.isArray(n.mainEntity)) {
          for (const q of n.mainEntity) {
            if (q.name && q.acceptedAnswer?.text) {
              faqs.push({
                q: stripTags(String(q.name)),
                a: stripTags(String(q.acceptedAnswer.text)),
              });
            }
          }
        }
      }
    } catch {}
  }
  return faqs.slice(0, 8);
}

function extractSources(html = '') {
  const map = new Map();
  const matches = html.matchAll(/href="(https?:\/\/[^"]+)"/gi);
  const labelMap = {
    'www.iismgulmarg.in': 'IISM Gulmarg (Official)',
    'www.snow-forecast.com': 'Snow-Forecast',
    'mausam.imd.gov.in': 'IMD Mausam Weather',
    'www.fis-ski.com': 'FIS (International Ski Federation)',
    'jandktourism.jk.gov.in': 'J&K Department of Tourism',
    'www.jktdc.co.in': 'JKTDC (Official)',
    'olixoratravels.com': 'Olixora Travels (Disclosed Referral)',
  };
  for (const m of matches) {
    let raw = m[1];
    if (/travinfo\.fun/i.test(raw)) continue;
    raw = raw.replace('/trip/winter-ski-course-gulmarg-2026/', '/trip/winter-ski-course-gulmarg/');
    try {
      const host = new URL(raw).host;
      if (!map.has(host)) {
        map.set(host, {
          label: labelMap[host] || host,
          url: raw,
          checkedAt: '2026-12-26',
        });
      }
    } catch {}
  }
  return [...map.values()];
}

function cleanHtml(rawHtml = '', mediaManifest = {}, slug = '') {
  let html = rawHtml;

  // Strip embedded <script> and <style> tags from WP content
  html = html.replace(/<script[\s\S]*?<\/script>/gi, '');
  html = html.replace(/<style[\s\S]*?<\/style>/gi, '');

  // Strip raw WordPress shortcodes (e.g. [mc4wp_form id=184]) & empty ez-toc spans
  html = html.replace(/\[mc4wp_form[^\]]*\]/gi, '');
  html = html.replace(/<span[^>]*class="[^"]*ez-toc-section[^"]*"[^>]*><\/span>/gi, '');
  html = html.replace(/<p>\s*<\/p>/gi, '');

  // Strip AIOSEO and Easy Table of Contents (ez-toc) inline blocks (we render a crisp native TOC)
  html = html.replace(/<div[^>]*id="ez-toc-container"[\s\S]*?<\/nav>\s*<\/div>/gi, '');
  html = html.replace(/<div[^>]*class="[^"]*aioseo-toc[^"]*"[\s\S]*?<\/div>\s*<\/div>/gi, '');

  // Rewrite image URLs to local migrated paths + strip srcset pointing to live WP
  html = html.replace(/srcset="[^"]*"/gi, '');
  html = html.replace(/sizes="[^"]*"/gi, '');
  html = html.replace(/https:\/\/travinfo\.fun\/wp-content\/uploads\/[^"'\s)]+/gi, (url) => {
    const clean = url.split('?')[0];
    return mediaManifest[clean] || clean;
  });

  // Ensure lazy loading & async decoding on inline images
  html = html.replace(/<img\b(?![^>]*loading=)/gi, '<img loading="lazy" decoding="async"');

  // Fix stale Olixora -2026 links, prevent off-topic Gulmarg links in Auli/Solang/Kufri guides,
  // and cap repetitive in-body referral links to at most 1 clearly disclosed link per guide
  html = html.replace(
    /https:\/\/olixoratravels\.com\/trip\/winter-ski-course-gulmarg-2026\/?/gi,
    'https://olixoratravels.com/trip/winter-ski-course-gulmarg/'
  );
  const nonGulmargDest = ['auli-skiing-guide', 'solang-valley-skiing-guide', 'kufri-skiing-guide'].includes(slug);
  let olixCount = 0;
  html = html.replace(/<a\b([^>]*href="https:\/\/olixoratravels\.com[^"]*"[^>]*)>([\s\S]*?)<\/a>/gi, (_full, attrs, inner) => {
    olixCount++;
    if (nonGulmargDest || olixCount > 1) {
      return `<a href="/compare/">${stripTags(inner) || 'Compare ski institutes & operators'}</a>`;
    }
    const cleaned = attrs.replace(/\srel="[^"]*"/gi, '').replace(/\starget="[^"]*"/gi, '');
    return `<a${cleaned} target="_blank" rel="sponsored noopener noreferrer">${inner}</a>`;
  });

  // Rewrite internal links pointing to merged or legacy broken slugs on live WP
  html = html.replace(/https?:\/\/(?:www\.)?travinfo\.fun\//gi, '/');
  html = html.replace(/href="\/winter-ski-course-gulmarg\/?"/gi, 'href="/beginner-skiing-course-in-gulmarg/"');
  html = html.replace(/href="\/best-places-to-learn-skiing-in-india\/?"/gi, 'href="/best-ski-resorts-in-india/"');
  html = html.replace(/href="\/is-skiing-difficult-for-beginners\/?"/gi, 'href="/is-skiing-difficult/"');
  html = html.replace(/href="\/skiing-equipment-explained-for-beginners\/?"/gi, 'href="/skiing-equipment-beginners/"');

  // Remove duplicate leading/empty paragraphs
  html = html.replace(/<p>\s*(&nbsp;|\s)*<\/p>/gi, '');

  // Wrap raw tables without wp-block-table in .table-scroll
  html = html.replace(/(?<!<figure[^>]*class="[^"]*wp-block-table[^"]*"[^>]*>\s*)(<table[\s\S]*?<\/table>)/gi, '<div class="table-scroll">$1</div>');

  // Make sure every h2/h3 has clean deterministic IDs for our Table of Contents
  const usedIds = new Set();
  html = html.replace(/<(h[23])([^>]*)>([\s\S]*?)<\/\1>/gi, (full, tag, attrs, inner) => {
    if (/\bid="/i.test(attrs)) return full;
    let id = stripTags(inner)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);
    if (!id) id = `section-${usedIds.size + 1}`;
    let finalId = id;
    let n = 2;
    while (usedIds.has(finalId)) {
      finalId = `${id}-${n++}`;
    }
    usedIds.add(finalId);
    return `<${tag}${attrs} id="${finalId}">${inner}</${tag}>`;
  });

  // Collapse leading indentation on HTML lines so markup is clean & compact
  html = html
    .split(/\r?\n/)
    .map((line) => line.trimStart())
    .join('\n');

  return html.trim();
}

function escapeYaml(str = '') {
  return JSON.stringify(String(str));
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const posts = JSON.parse(await fs.readFile(path.join(BACKUP_DIR, 'posts.json'), 'utf8'));
  const mediaManifest = JSON.parse(await fs.readFile(path.join(BACKUP_DIR, 'media-manifest.json'), 'utf8'));

  const bySlug = new Map(posts.map((p) => [p.slug, p]));
  const mergedBuckets = new Map();

  for (const [oldSlug, targetSlug] of Object.entries(MERGE_MAP)) {
    if (bySlug.has(oldSlug)) {
      const list = mergedBuckets.get(targetSlug) || [];
      list.push(bySlug.get(oldSlug));
      mergedBuckets.set(targetSlug, list);
    }
  }

  let count = 0;
  for (const post of posts) {
    if (MERGE_MAP[post.slug]) continue; // merged into target pillar

    const title = decodeHtml(post.title?.rendered || post.slug);
    const rawContent = post.content?.rendered || '';
    const mergedPosts = mergedBuckets.get(post.slug) || [];

    let combinedHtml = cleanHtml(rawContent, mediaManifest, post.slug);
    const faqs = extractFaqs(rawContent);
    const sources = extractSources(rawContent).filter(
      (s) => !( ['auli-skiing-guide', 'solang-valley-skiing-guide', 'kufri-skiing-guide'].includes(post.slug) && /olixora/i.test(s.url) )
    );
    const mergedFrom = [];

    for (const mp of mergedPosts) {
      mergedFrom.push(`/${mp.slug}/`);
      const mergedTitle = decodeHtml(mp.title?.rendered || mp.slug);
      const mergedClean = cleanHtml(mp.content?.rendered || '', mediaManifest, post.slug);
      combinedHtml += `\n\n<hr class="my-10 border-mist" />\n\n<h2 id="merged-${mp.slug}">Extended Deep-Dive: ${mergedTitle}</h2>\n\n${mergedClean}`;
      for (const f of extractFaqs(mp.content?.rendered || '')) {
        if (!faqs.some((e) => e.q === f.q)) faqs.push(f);
      }
      for (const s of extractSources(mp.content?.rendered || '')) {
        if (!sources.some((e) => e.url === s.url)) sources.push(s);
      }
    }

    const plainText = stripTags(combinedHtml);
    const wordCount = plainText.split(/\s+/).filter(Boolean).length;
    const readingMinutes = Math.max(3, Math.round(wordCount / 220));
    const description =
      stripTags(post.excerpt?.rendered || '').slice(0, 158) ||
      `${title} — Practical Himalayan skiing logistics, trade-offs, and verified planning baselines.`;

    const featUrl = post._embedded?.['wp:featuredmedia']?.[0]?.source_url?.split('?')[0];
    const heroImage = featUrl ? mediaManifest[featUrl] || featUrl : undefined;
    const heroAlt = decodeHtml(post._embedded?.['wp:featuredmedia']?.[0]?.alt_text || title);

    const qa = QUICK_ANSWERS[post.slug] || {
      summary: description,
      bestWindow: 'Mid-Jan to Late Feb',
      difficulty: 'Beginner friendly',
      skipIf: 'You expect guaranteed daily snow without checking the live 72-hour forecast first.',
    };

    const pillar = PILLAR_MAP[post.slug] || 'guide';
    const destinations = detectDestinations(post.slug, `${title} ${description}`);
    const featured = [
      'gulmarg-skiing-guide',
      'auli-skiing-guide',
      'beginner-skiing-course-in-gulmarg',
      'skiing-cost-india',
      'what-to-wear-for-skiing',
      'gulmarg-vs-auli-for-beginners',
    ].includes(post.slug);

    const frontmatter = [
      '---',
      `title: ${escapeYaml(title)}`,
      `description: ${escapeYaml(description)}`,
      `slug: ${escapeYaml(post.slug)}`,
      `wpId: ${post.id}`,
      `pillar: ${escapeYaml(pillar)}`,
      `topic: "skiing"`,
      `destinations: ${JSON.stringify(destinations)}`,
      `author: "travinfo-field-desk"`,
      `publishedAt: ${escapeYaml(post.date.slice(0, 10))}`,
      `updatedAt: ${escapeYaml(post.modified.slice(0, 10))}`,
      `lastFieldVerified: "2026-12-26"`,
      `confidence: "desk-researched"`,
      `readingMinutes: ${readingMinutes}`,
      `wordCount: ${wordCount}`,
      heroImage ? `heroImage: ${escapeYaml(heroImage)}` : null,
      heroImage ? `heroAlt: ${escapeYaml(heroAlt)}` : null,
      `featured: ${featured}`,
      `quickAnswer: ${JSON.stringify(qa)}`,
      PROS_CONS[post.slug]?.pros ? `pros: ${JSON.stringify(PROS_CONS[post.slug].pros)}` : null,
      PROS_CONS[post.slug]?.cons ? `cons: ${JSON.stringify(PROS_CONS[post.slug].cons)}` : null,
      `sources: ${JSON.stringify(sources)}`,
      `faqs: ${JSON.stringify(faqs.slice(0, 8))}`,
      TOOL_EMBED_MAP[post.slug] ? `embedTool: ${escapeYaml(TOOL_EMBED_MAP[post.slug])}` : null,
      `mergedFrom: ${JSON.stringify(mergedFrom)}`,
      '---',
    ]
      .filter(Boolean)
      .join('\n');

    // Note: Keep as .md so raw migrated WordPress HTML renders natively without JSX curly-brace conflicts
    const filePath = path.join(OUT_DIR, `${post.slug}.md`);
    await fs.writeFile(filePath, `${frontmatter}\n\n${combinedHtml}\n`, 'utf8');
    count++;
  }

  console.log(`Migrated ${count} active guide files (merged ${Object.keys(MERGE_MAP).length} cannibalizing posts) into ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
