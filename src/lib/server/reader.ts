import type { Feed, Snapshot } from './model';
import { fetchXml } from './fetch';
import { parseFeed } from './model';
import { readSnapshot, writeSnapshot } from './store';
const FRESH_MS = 20 * 60_000;
export async function loadFeed(feed: Feed, force = false): Promise<Snapshot> {
  const old = await readSnapshot(feed.id);
  if (!force && old?.attemptedAt && Date.now() - Date.parse(old.attemptedAt) < FRESH_MS) return old;
  const attemptedAt = new Date().toISOString();
  try {
    const articles = parseFeed(await fetchXml(feed.url), feed, attemptedAt, old?.articles);
    const next: Snapshot = { feedId: feed.id, fetchedAt: attemptedAt, attemptedAt, error: null, articles };
    await writeSnapshot(next); return next;
  } catch (error) {
    const next: Snapshot = { feedId: feed.id, fetchedAt: old?.fetchedAt ?? null, attemptedAt, error: error instanceof Error ? error.message : 'Fetch failed', articles: old?.articles ?? [] };
    await writeSnapshot(next); return next;
  }
}
export async function loadFeeds(feeds: Feed[], forceId?: string): Promise<Snapshot[]> {
  const results: Snapshot[] = [];
  for (let i = 0; i < feeds.length; i += 4) results.push(...await Promise.all(feeds.slice(i, i + 4).map((f) => loadFeed(f, f.id === forceId))));
  return results;
}
