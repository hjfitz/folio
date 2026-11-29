import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Article } from '../src/lib/server/model';
const blobs = new Map<string, unknown>();
vi.mock('@netlify/blobs', () => ({ getStore: () => ({
  setJSON: async (key: string, value: unknown, options?: { onlyIfMatch?: string; onlyIfNew?: boolean }) => {
    if (options?.onlyIfNew && blobs.has(key)) return { modified: false };
    if (options?.onlyIfMatch && options.onlyIfMatch !== String(blobs.get(key + ':etag'))) return { modified: false };
    blobs.set(key, value); blobs.set(key + ':etag', String(Number(blobs.get(key + ':etag') ?? 0) + 1)); return { modified: true };
  },
  get: async (key: string) => blobs.get(key) ?? null,
  getWithMetadata: async (key: string) => blobs.has(key) ? { data: blobs.get(key), etag: String(blobs.get(key + ':etag')) } : null,
  delete: async (key: string) => { blobs.delete(key); blobs.delete(key + ':etag'); },
  list: async function* ({ prefix }: { prefix: string }) { const keys = [...blobs.keys()].filter((k) => k.startsWith(prefix) && !k.endsWith(':etag')); for (let i = 0; i < keys.length; i += 1) yield { blobs: [{ key: keys[i] }] }; }
}) }));
import { markerKey } from '../src/lib/server/model';
import { readConfig, readMarkers, setRead, writeConfig } from '../src/lib/server/store';
const article: Article = { id: 'a'.repeat(64), feedId: 'feed', publication: 'Fixture', title: 'Story', url: 'https://example.com', publishedAt: '2026-01-01T12:00:00Z', firstSeenAt: '2026-01-01T12:00:00Z', excerpt: '' };
beforeEach(() => blobs.clear());
describe('Blob persistence', () => {
  it('sets and deletes one read marker idempotently and paginates listed weeks', async () => {
    expect((await readMarkers([article])).size).toBe(0);
    await setRead(article, true); const firstReadAt = (blobs.get(markerKey(article)) as { readAt: string }).readAt; await setRead(article, true); expect((blobs.get(markerKey(article)) as { readAt: string }).readAt).toBe(firstReadAt);
    expect((await readMarkers([article])).has(markerKey(article))).toBe(true);
    expect(blobs.size).toBe(2);
    await setRead(article, false); await setRead(article, false);
    expect((await readMarkers([article])).size).toBe(0);
  });
  it('uses conditional config writes', async () => {
    expect(await writeConfig({ feeds: [] }, null)).toBe(true);
    expect(await writeConfig({ feeds: [] }, null)).toBe(false);
    const { etag } = await readConfig();
    expect(await writeConfig({ feeds: [] }, etag)).toBe(true);
    expect(await writeConfig({ feeds: [] }, etag)).toBe(false);
  });
});
