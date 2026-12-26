import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const GET: APIRoute = async () => {
  const guides = (await getCollection('guides')).sort(
    (a, b) => new Date(b.data.updatedAt).getTime() - new Date(a.data.updatedAt).getTime()
  );

  const items = guides
    .map(
      ({ data }) => `    <item>
      <title>${esc(data.title)}</title>
      <link>https://travinfo.fun/${data.slug}/</link>
      <guid>https://travinfo.fun/${data.slug}/</guid>
      <pubDate>${new Date(data.updatedAt).toUTCString()}</pubDate>
      <description>${esc(data.description)}</description>
    </item>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Travinfo Field Manual</title>
    <link>https://travinfo.fun/</link>
    <description>Independent Himalayan skiing guides, honest pros &amp; cons, and seasonal conditions in India.</description>
    <language>en-IN</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
};
