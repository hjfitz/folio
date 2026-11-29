import type { RequestHandler } from './$types';
import { getDigestArticles } from '#lib/server/digest.ts';

function escapeXml(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: RequestHandler = async ({ url }) => {
  const articles = await getDigestArticles();
  const digestUrl = new URL('/digest', url).href;
  const items = articles.map((article) => {
    const date = article.publishedAt ?? article.firstSeenAt;
    return `<item>
<title>${escapeXml(article.title)}</title>
<category>${escapeXml(article.publication)}</category>
<link>${escapeXml(article.url)}</link>
<guid isPermaLink="false">urn:folio:article:${article.id}</guid>
<pubDate>${new Date(date).toUTCString()}</pubDate>
<description>${escapeXml(article.excerpt)}</description>
</item>`;
  }).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>Folio · This week's feed</title>
<link>${escapeXml(digestUrl)}</link>
<description>A rolling seven-day digest of selected public publications.</description>
<language>en</language>
${items}
</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'X-Content-Type-Options': 'nosniff' } });
};
