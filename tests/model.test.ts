import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { articleId, isoWeekLondon, markerKey, parseFeed, selectArticles, type Feed, type Snapshot } from '../src/lib/server/model';
const feed: Feed = { id: 'fixed-feed', url: 'https://example.com/feed', name: 'Fixture', showInReader: true, includeInDigest: false };
const rss = readFileSync(new URL('./fixtures/rss.xml', import.meta.url), 'utf8');
const atom = readFileSync(new URL('./fixtures/atom.xml', import.meta.url), 'utf8');
describe('feed normalization', () => {
  it('parses RSS, strips markup, and retains undated first-seen and IDs', () => {
    const first = parseFeed(rss, feed, '2026-11-29T12:00:00Z');
    const again = parseFeed(rss, feed, '2026-12-02T12:00:00Z', first);
    expect(first).toHaveLength(2);
    expect(first.find((a) => a.title === 'A & B')?.excerpt).toBe('Hello world.');
    expect(first.find((a) => a.title === 'A & B')?.url).toBe('https://example.com/a');
    expect(again.map((a) => a.id).sort()).toEqual(first.map((a) => a.id).sort());
    expect(again.find((a) => a.title === 'Undated')?.firstSeenAt).toBe('2026-11-29T12:00:00Z');
    expect(first.find((a) => a.title === 'A & B')?.id).toBe(articleId(feed.id, 'item-1'));
  });
  it('parses Atom alternate links and entry IDs', () => {
    const [entry] = parseFeed(atom, feed, '2026-11-29T12:00:00Z');
    expect(entry.url).toBe('https://example.com/atom');
    expect(entry.id).toBe(articleId(feed.id, 'tag:example.com,2026:one'));
    expect(entry.excerpt).toBe('Atom summary');
  });
  it('uses London ISO week year across rollover', () => {
    expect(isoWeekLondon('2021-01-01T12:00:00Z')).toBe('2020-W53');
    expect(isoWeekLondon('2026-12-31T23:30:00Z')).toBe('2026-W53');
    expect(isoWeekLondon('2027-01-03T23:30:00Z')).toBe('2026-W53');
  });
  it('uses independent reader and digest inclusion', () => {
    const articles = parseFeed(rss, feed, '2026-11-29T12:00:00Z');
    const snapshot: Snapshot = { feedId: feed.id, fetchedAt: '2026-11-29T12:00:00Z', attemptedAt: '2026-11-29T12:00:00Z', error: 'offline', articles };
    expect(selectArticles([feed], [snapshot], 'reader')).toHaveLength(2);
    expect(selectArticles([feed], [snapshot], 'digest', Date.parse('2026-11-29T12:00:00Z'))).toHaveLength(0);
    expect(selectArticles([{ ...feed, showInReader: false, includeInDigest: true }], [snapshot], 'digest', Date.parse('2026-11-29T12:00:00Z'))).toHaveLength(2);
    expect(markerKey(articles[0])).toMatch(/^read\/2026-W48\/[a-f0-9]{64}\.json$/);
  });
});
