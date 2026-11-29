import { readFileSync } from 'node:fs';
import { beforeEach, expect, it, vi } from 'vitest';
import type { Article } from '../src/lib/server/model';
const mocks = vi.hoisted(() => ({ read: vi.fn(), write: vi.fn(), fetch: vi.fn() }));
vi.mock('../src/lib/server/store', () => ({ readReaderContent: mocks.read, writeReaderContent: mocks.write }));
vi.mock('../src/lib/server/fetch', async (importOriginal) => ({ ...(await importOriginal<object>()), fetchArticleHtml: mocks.fetch }));
import { loadReaderContent } from '../src/lib/server/article-reader';
const html = readFileSync(new URL('./fixtures/article.html', import.meta.url), 'utf8');
const article: Article = { id: 'a'.repeat(64), feedId: 'feed', publication: 'Publisher', title: 'Story', url: 'https://publisher.example/story', publishedAt: null, firstSeenAt: '2026-11-29T00:00:00Z', excerpt: '' };
beforeEach(() => vi.resetAllMocks());
it('extracts once and reuses a fresh private reading copy', async () => {
  mocks.read.mockResolvedValueOnce(null);
  mocks.fetch.mockResolvedValue({ html, url: article.url });
  const result = await loadReaderContent(article);
  expect(result.content?.blocks.length).toBeGreaterThan(2);
  expect(mocks.write).toHaveBeenCalledOnce();
  const saved = mocks.write.mock.calls[0][1];
  mocks.read.mockResolvedValueOnce(saved);
  const again = await loadReaderContent(article);
  expect(again.content).toEqual(result.content);
  expect(mocks.fetch).toHaveBeenCalledOnce();
});
it('shows a stale reading copy when the publisher becomes unavailable', async () => {
  const content = { byline: null, blocks: [{ kind: 'paragraph', segments: [{ text: 'Saved story', href: null }] }] };
  mocks.read.mockResolvedValue({ sourceUrl: article.url, fetchedAt: '2020-01-01T00:00:00Z', content });
  mocks.fetch.mockRejectedValue(new Error('offline'));
  expect(await loadReaderContent(article)).toEqual({ content, stale: true });
});
it('does not reuse a cached copy after the article URL changes', async () => {
  mocks.read.mockResolvedValue({ sourceUrl: 'https://other.example/story', fetchedAt: new Date().toISOString(), content: { byline: null, blocks: [] } });
  mocks.fetch.mockRejectedValue(new Error('offline'));
  expect(await loadReaderContent(article)).toEqual({ content: null, stale: false });
});
