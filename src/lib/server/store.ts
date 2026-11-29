import { getStore } from '@netlify/blobs';
import type { Article, Config, Snapshot } from './model';
import { markerKey } from './model';
import type { ReaderContent } from './extract';
export type CachedReaderContent = { sourceUrl: string; fetchedAt: string; content: ReaderContent };
const store = () => getStore({ name: 'folio', consistency: 'strong', ...(process.env.NETLIFY_SITE_ID && process.env.NETLIFY_AUTH_TOKEN ? { siteID: process.env.NETLIFY_SITE_ID, token: process.env.NETLIFY_AUTH_TOKEN } : {}) });
export async function readConfig(): Promise<{ config: Config; etag: string | null }> {
  const result = await store().getWithMetadata('config/feeds.json', { type: 'json' });
  return { config: (result?.data as Config | null) ?? { feeds: [] }, etag: result?.etag ?? null };
}
export async function writeConfig(config: Config, etag: string | null): Promise<boolean> {
  const result = await store().setJSON('config/feeds.json', config, etag ? { onlyIfMatch: etag } : { onlyIfNew: true });
  return result.modified;
}
export async function readSnapshot(feedId: string): Promise<Snapshot | null> { return await store().get(`cache/${feedId}.json`, { type: 'json' }) as Snapshot | null; }
export async function writeSnapshot(snapshot: Snapshot): Promise<void> { await store().setJSON(`cache/${snapshot.feedId}.json`, snapshot); }
export async function readReaderContent(articleId: string): Promise<CachedReaderContent | null> { return await store().get(`content/${articleId}.json`, { type: 'json' }) as CachedReaderContent | null; }
export async function writeReaderContent(articleId: string, value: CachedReaderContent): Promise<void> { await store().setJSON(`content/${articleId}.json`, value); }
export async function readMarkers(articles: Article[]): Promise<Set<string>> {
  const keys = new Set(articles.map((a) => markerKey(a).split('/').slice(0, 2).join('/') + '/'));
  const found = new Set<string>();
  await Promise.all([...keys].map(async (prefix) => { for await (const page of store().list({ prefix, paginate: true })) for (const blob of page.blobs) found.add(blob.key); }));
  return found;
}
export async function setRead(a: Article, read: boolean): Promise<void> {
  const key = markerKey(a);
  if (read) {
    const existing = await store().get(key, { type: 'json' });
    if (!existing) await store().setJSON(key, { readAt: new Date().toISOString() }, { onlyIfNew: true });
  } else await store().delete(key);
}
