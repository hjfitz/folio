import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ readSnapshot: vi.fn(), writeSnapshot: vi.fn(), fetchXml: vi.fn() }));
vi.mock('../src/lib/server/store', () => ({ readSnapshot: mocks.readSnapshot, writeSnapshot: mocks.writeSnapshot }));
vi.mock('../src/lib/server/fetch', () => ({ fetchXml: mocks.fetchXml }));
import { loadFeed } from '../src/lib/server/reader';
import type { Feed, Snapshot } from '../src/lib/server/model';
const feed: Feed = { id: 'feed', name: 'Fixture', url: 'https://example.com/rss', showInReader: true, includeInDigest: false };
beforeEach(() => { vi.resetAllMocks(); });
describe('feed fallback', () => {
  it('keeps successful entries when a refresh fails', async () => {
    const old: Snapshot = { feedId: 'feed', fetchedAt: '2026-01-01T00:00:00Z', attemptedAt: '2026-01-01T00:00:00Z', error: null, articles: [{ id: 'item', feedId: 'feed', publication: 'Fixture', title: 'Saved', url: 'https://example.com/saved', publishedAt: null, firstSeenAt: '2026-01-01T00:00:00Z', excerpt: '' }] };
    mocks.readSnapshot.mockResolvedValue(old);
    mocks.fetchXml.mockRejectedValue(new Error('offline'));
    const result = await loadFeed(feed, true);
    expect(result.articles).toEqual(old.articles);
    expect(result.error).toBe('offline');
    expect(result.fetchedAt).toBe(old.fetchedAt);
    expect(mocks.writeSnapshot).toHaveBeenCalledWith(result);
  });
  it('distinguishes a first failed fetch from stale entries', async () => {
    mocks.readSnapshot.mockResolvedValue(null);
    mocks.fetchXml.mockRejectedValue(new Error('offline'));
    const result = await loadFeed(feed, true);
    expect(result.articles).toEqual([]);
    expect(result.fetchedAt).toBeNull();
  });
});
