import { createHash } from 'node:crypto';
import { XMLParser } from 'fast-xml-parser';
import { decode } from 'html-entities';

export type Feed = { id: string; url: string; name: string; showInReader: boolean; includeInDigest: boolean };
export type Article = { id: string; feedId: string; publication: string; title: string; url: string; publishedAt: string | null; firstSeenAt: string; excerpt: string };
export type Snapshot = { feedId: string; fetchedAt: string | null; attemptedAt: string | null; error: string | null; articles: Article[] };
export type Config = { feeds: Feed[] };

const array = <T>(value: T | T[] | undefined): T[] => value == null ? [] : Array.isArray(value) ? value : [value];
const string = (value: unknown): string => value == null ? '' : typeof value === 'object' ? String((value as Record<string, unknown>)['#text'] ?? '') : String(value);
const clean = (value: unknown): string => string(value).replace(/&nbsp;|&#160;/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&#39;/gi, "'").replace(/<[^>]*>/g, ' ').replace(/\s+([.,;:!?])/g, '$1').replace(/\s+/g, ' ').trim();
export function cleanExcerpt(value: unknown): string {
  const decoded = decode(decode(string(value)));
  const plain = decoded.replace(/<[^>]*>/g, ' ').replace(/\u00a0/g, ' ').replace(/\s+([.,;:!?])/g, '$1').replace(/\s+/g, ' ').trim();
  if (!/[\p{L}\p{N}]/u.test(plain)) return '';
  if (plain.length < 360) return plain;
  const prefix = plain.slice(0, 360);
  const boundary = prefix.lastIndexOf(' ');
  if (boundary < 0) return '';
  const complete = prefix.slice(0, boundary);
  return `${complete.replace(/[\s.,;:!?\u2026-]+$/u, '')}…`;
}
export function normalUrl(input: string): string | null {
  try { const url = new URL(input); if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null; url.hash = ''; return url.href; } catch { return null; }
}
export function articleId(feedId: string, identity: string): string { return createHash('sha256').update(`${feedId}\0${identity}`).digest('hex'); }
const FEED_ACCENTS = ['#285540', '#365a78', '#704a63', '#79532f', '#52643a', '#70524b', '#445b73', '#655079'];
export function feedAccent(feedId: string): string {
  const index = createHash('sha256').update(feedId).digest()[0] % FEED_ACCENTS.length;
  return FEED_ACCENTS[index];
}
export function parseFeed(xml: string, feed: Feed, now: string, prior: Article[] = []): Article[] {
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_', textNodeName: '#text', processEntities: false });
  const doc = parser.parse(xml);
  const rss = doc.rss?.channel ?? doc['rdf:RDF'];
  const atom = doc.feed;
  if (!rss && !atom) throw new Error('Unsupported RSS or Atom document');
  const entries = array<Record<string, any>>(rss ? rss.item : atom.entry);
  const previous = new Map(prior.map((item) => [item.id, item]));
  const out = new Map<string, Article>();
  for (const entry of entries.slice(0, 300)) {
    const linkRaw = rss ? string(entry.link) : string(array<any>(entry.link).find((l) => l?.['@_rel'] === 'alternate' && l?.['@_href'])?.['@_href'] ?? array<any>(entry.link).find((l) => l?.['@_href'])?.['@_href'] ?? entry.link);
    const url = normalUrl(linkRaw);
    if (!url) continue;
    const identity = clean(rss ? entry.guid : entry.id) || url;
    const id = articleId(feed.id, identity);
    const dateRaw = clean(rss ? (entry.pubDate ?? entry['dc:date']) : (entry.published ?? entry.updated));
    const stamp = dateRaw ? Date.parse(dateRaw) : NaN;
    const publishedAt = Number.isFinite(stamp) ? new Date(stamp).toISOString() : null;
    const title = clean(entry.title) || 'Untitled article';
    const excerpt = cleanExcerpt(rss ? (entry.description ?? entry['content:encoded']) : (entry.summary ?? entry.content));
    out.set(id, { id, feedId: feed.id, publication: feed.name, title, url, publishedAt, firstSeenAt: previous.get(id)?.firstSeenAt ?? now, excerpt });
  }
  return [...out.values()].sort(compareArticles).slice(0, 100);
}
export function articleTime(a: Article): string { return a.publishedAt ?? a.firstSeenAt; }
export function compareArticles(a: Article, b: Article): number { return articleTime(b).localeCompare(articleTime(a)) || a.publication.localeCompare(b.publication) || a.id.localeCompare(b.id); }
export function isoWeekLondon(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(iso));
  const get = (key: string) => Number(parts.find((p) => p.type === key)?.value);
  const date = new Date(Date.UTC(get('year'), get('month') - 1, get('day')));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const year = date.getUTCFullYear();
  const first = new Date(Date.UTC(year, 0, 1));
  const week = Math.ceil((((date.getTime() - first.getTime()) / 86400000) + 1) / 7);
  return `${year}-W${String(week).padStart(2, '0')}`;
}
export const markerKey = (a: Article): string => `read/${isoWeekLondon(articleTime(a))}/${a.id}.json`;
export function selectArticles(feeds: Feed[], snapshots: Snapshot[], scope: 'reader' | 'digest', now = Date.now()): Article[] {
  const selected = new Set(feeds.filter((f) => scope === 'reader' ? f.showInReader : f.includeInDigest).map((f) => f.id));
  const cutoff = now - 7 * 86400000;
  return snapshots.flatMap((s) => selected.has(s.feedId) ? s.articles : []).filter((a) => scope === 'reader' || (Date.parse(articleTime(a)) >= cutoff && Date.parse(articleTime(a)) <= now)).sort(compareArticles).map((article) => ({ ...article, excerpt: cleanExcerpt(article.excerpt) }));
}
