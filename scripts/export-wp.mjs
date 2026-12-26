import fs from 'node:fs/promises';
import path from 'node:path';

const BASE = 'https://travinfo.fun/wp-json/wp/v2';
const OUT_DIR = path.resolve('wp-backup');
const MEDIA_DIR = path.resolve('public/images/migrated');

async function fetchJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'TravinfoMigrator/1.0' } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

async function downloadFile(url, dest) {
  try {
    await fs.access(dest);
    return 'skipped';
  } catch {}
  const res = await fetch(url, { headers: { 'User-Agent': 'TravinfoMigrator/1.0' } });
  if (!res.ok) return `err:${res.status}`;
  const buf = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(dest, buf);
  return 'downloaded';
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.mkdir(MEDIA_DIR, { recursive: true });

  console.log('Exporting WordPress posts, pages, categories, and media...');
  const [posts, pages, categories, media] = await Promise.all([
    fetchJson(`${BASE}/posts?per_page=100&_embed=1`),
    fetchJson(`${BASE}/pages?per_page=50`),
    fetchJson(`${BASE}/categories?per_page=50`),
    fetchJson(`${BASE}/media?per_page=100`),
  ]);

  await Promise.all([
    fs.writeFile(path.join(OUT_DIR, 'posts.json'), JSON.stringify(posts, null, 2)),
    fs.writeFile(path.join(OUT_DIR, 'pages.json'), JSON.stringify(pages, null, 2)),
    fs.writeFile(path.join(OUT_DIR, 'categories.json'), JSON.stringify(categories, null, 2)),
    fs.writeFile(path.join(OUT_DIR, 'media.json'), JSON.stringify(media, null, 2)),
  ]);

  console.log(`Saved JSON backup: ${posts.length} posts, ${pages.length} pages, ${categories.length} categories, ${media.length} media entries.`);

  // Download featured media + images referenced inside the 22 posts
  const referencedUrls = new Set();
  for (const p of posts) {
    const feat = p._embedded?.['wp:featuredmedia']?.[0]?.source_url;
    if (feat) referencedUrls.add(feat);
    const matches = (p.content?.rendered || '').matchAll(/https:\/\/travinfo\.fun\/wp-content\/uploads\/[^"'\s)]+/g);
    for (const m of matches) {
      // Skip intermediate resize duplicates if base filename exists, keep exact URLs so src rewriting works 1:1
      referencedUrls.add(m[0]);
    }
  }
  // Also include logo & favicon
  for (const m of media) {
    if (/travinfo-(logo|fav)|about-travinfo/i.test(m.source_url)) {
      referencedUrls.add(m.source_url);
    }
  }

  let ok = 0;
  let fail = 0;
  const urlList = [...referencedUrls];
  const manifest = {};

  for (let i = 0; i < urlList.length; i += 6) {
    const batch = urlList.slice(i, i + 6);
    await Promise.all(
      batch.map(async (url) => {
        const cleanPath = url.split('?')[0];
        const filename = path.basename(cleanPath).replace(/[^a-zA-Z0-9._-]/g, '-');
        const dest = path.join(MEDIA_DIR, filename);
        const status = await downloadFile(cleanPath, dest);
        if (status === 'downloaded' || status === 'skipped') {
          manifest[cleanPath] = `/images/migrated/${filename}`;
          ok++;
        } else {
          console.warn(`Failed (${status}): ${cleanPath}`);
          fail++;
        }
      })
    );
  }

  await fs.writeFile(path.join(OUT_DIR, 'media-manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`Media export complete: ${ok} ok, ${fail} failed.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
