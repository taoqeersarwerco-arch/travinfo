import fs from 'node:fs/promises';
import path from 'node:path';

const DIST_DIR = path.resolve('dist');

async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) files.push(...(await walk(full)));
    else if (e.name.endsWith('.html')) files.push(full);
  }
  return files;
}

async function main() {
  const files = await walk(DIST_DIR);
  const brokenInternal = [];
  const brokenImages = [];
  const deadPlaceholders = [];
  const staleOlixora = [];
  const missingRelSponsored = [];
  const rawCodeBlocks = [];
  const wpShortcodes = [];
  let totalLinks = 0;

  for (const file of files) {
    const html = await fs.readFile(file, 'utf8');
    const rel = path.relative(DIST_DIR, file);

    // Dead href="#" checks
    const dead = html.match(/href="#"/g);
    if (dead) deadPlaceholders.push({ file: rel, count: dead.length });

    // Accidental Shiki code blocks from indented WP HTML
    const preBlocks = html.match(/<pre\b[^>]*class="[^"]*astro-code/gi);
    if (preBlocks) rawCodeBlocks.push({ file: rel, count: preBlocks.length });

    // Leftover WordPress shortcodes
    const sc = html.match(/\[mc4wp_form[^\]]*\]/gi);
    if (sc) wpShortcodes.push({ file: rel, count: sc.length });

    // Local image existence checks (src and og:image)
    const imgRefs = html.matchAll(/(?:src|content)="(\/images\/[^"#?]+)"/gi);
    for (const m of imgRefs) {
      const target = m[1].replace(/^\/+/, '');
      try {
        await fs.access(path.join(DIST_DIR, target));
      } catch {
        brokenImages.push({ file: rel, image: m[1] });
      }
    }

    // Stale Olixora -2026 slugs
    if (/winter-ski-course-gulmarg-2026/i.test(html)) {
      staleOlixora.push(rel);
    }

    // Olixora rel="sponsored" check
    const olixTags = html.matchAll(/<a\b[^>]*href="https:\/\/olixoratravels\.com[^"]*"[^>]*>/gi);
    for (const m of olixTags) {
      if (!/rel="[^"]*sponsored/i.test(m[0])) {
        missingRelSponsored.push({ file: rel, tag: m[0] });
      }
    }

    // Internal link check
    const hrefs = html.matchAll(/href="(\/[^"#?]*)"/gi);
    for (const m of hrefs) {
      const target = m[1];
      if (target.startsWith('/_astro/') || target.startsWith('/images/') || target.startsWith('/pagefind/') || target === '/favicon.svg' || target === '/rss.xml' || target === '/sitemap-index.xml' || target === '/llms.txt') continue;
      totalLinks++;
      const clean = target.replace(/^\/+/, '');
      const candidates = [
        path.join(DIST_DIR, clean, 'index.html'),
        path.join(DIST_DIR, clean),
      ];
      let exists = false;
      for (const c of candidates) {
        try {
          const stat = await fs.stat(c);
          if (stat.isFile()) {
            exists = true;
            break;
          }
        } catch {}
      }
      if (!exists) {
        brokenInternal.push({ file: rel, target });
      }
    }
  }

  console.log(`Audited ${files.length} HTML pages (${totalLinks} internal links checked).`);
  console.log(`Dead href="#": ${deadPlaceholders.length}`);
  console.log(`Accidental raw HTML <pre> blocks: ${rawCodeBlocks.length}`);
  console.log(`Leftover WP shortcodes: ${wpShortcodes.length}`);
  console.log(`Broken local /images/ refs: ${brokenImages.length}`);
  console.log(`Stale Olixora -2026 links: ${staleOlixora.length}`);
  console.log(`Missing rel="sponsored" on affiliate links: ${missingRelSponsored.length}`);
  console.log(`Broken internal links: ${brokenInternal.length}`);

  if (deadPlaceholders.length) console.log('Dead:', deadPlaceholders);
  if (rawCodeBlocks.length) console.log('Raw code blocks:', rawCodeBlocks);
  if (wpShortcodes.length) console.log('Shortcodes:', wpShortcodes);
  if (brokenImages.length) console.log('Broken images:', brokenImages.slice(0, 20));
  if (staleOlixora.length) console.log('Stale:', staleOlixora);
  if (missingRelSponsored.length) console.log('Missing sponsored:', missingRelSponsored.slice(0, 10));
  if (brokenInternal.length) console.log('Broken:', brokenInternal.slice(0, 20));

  if (
    deadPlaceholders.length ||
    rawCodeBlocks.length ||
    wpShortcodes.length ||
    brokenImages.length ||
    staleOlixora.length ||
    missingRelSponsored.length ||
    brokenInternal.length
  ) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
