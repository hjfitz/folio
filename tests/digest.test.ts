import { expect, it, vi } from 'vitest';
import { render } from 'svelte/server';
import type { ComponentProps } from 'svelte';
import { XMLParser } from 'fast-xml-parser';
import type { Article, Config, Snapshot } from '../src/lib/server/model';

const fixture = vi.hoisted(() => ({ config: null as Config | null, snapshots: [] as Snapshot[] }));
vi.mock('../src/lib/server/store', () => ({ readConfig: async () => ({ config: fixture.config }) }));
vi.mock('../src/lib/server/reader', () => ({ loadFeeds: async () => fixture.snapshots }));

import DigestPage from '../src/routes/digest/+page.svelte';
import { load } from '../src/routes/digest/+page.server';
import { GET } from '../src/routes/digest.xml/+server';

it('serves the same public article IDs in HTML and RSS, without private state', async () => {
  const recent = new Date(Date.now() - 86400000).toISOString();
  const old = new Date(Date.now() - 10 * 86400000).toISOString();
  const article = (id: string, feedId: string, date: string): Article => ({
    id, feedId, publication: feedId === 'public' ? 'Public & Review' : 'Private Journal',
    title: feedId === 'public' ? 'Research <notes>' : 'Secret title',
    url: `https://example.com/${id}`, publishedAt: date, firstSeenAt: date,
    excerpt: feedId === 'public' ? 'Plain & clean excerpt' : 'Private excerpt'
  });
  fixture.config = { feeds: [
    { id: 'public', name: 'Public & Review', url: 'https://example.com/public-feed', showInReader: false, includeInDigest: true },
    { id: 'private', name: 'Private Journal', url: 'https://example.com/private-feed', showInReader: true, includeInDigest: false }
  ] };
  fixture.snapshots = [
    { feedId: 'public', fetchedAt: recent, attemptedAt: recent, error: null, articles: [article('a'.repeat(64), 'public', recent), article('b'.repeat(64), 'public', old)] },
    { feedId: 'private', fetchedAt: recent, attemptedAt: recent, error: null, articles: [article('c'.repeat(64), 'private', recent)] }
  ];
  const data = await load({} as Parameters<typeof load>[0]);
  if (!data) throw new Error('Digest load returned no data');
  const html = render(DigestPage, { props: { data: data as ComponentProps<typeof DigestPage>['data'] } }).body;
  const response = await GET({ url: new URL('https://folio.example/digest.xml') } as Parameters<typeof GET>[0]);
  const xml = await response.text();
  const doc = new XMLParser({ ignoreAttributes: false }).parse(xml);
  const items = doc.rss.channel.item;
  const rssIds = (Array.isArray(items) ? items : [items]).map((item: { guid: { '#text': string } }) => item.guid['#text'].replace('urn:folio:article:', ''));
  const htmlIds = [...html.matchAll(/data-article-id="([a-f0-9]{64})"/g)].map((match) => match[1]);
  expect(htmlIds).toEqual(rssIds);
  expect(htmlIds).toEqual(['a'.repeat(64)]);
  expect(response.headers.get('content-type')).toBe('application/rss+xml; charset=utf-8');
  expect(xml).toContain('<category>Public &amp; Review</category>');
  expect(xml).toContain('<title>Research &lt;notes&gt;</title>');
  expect(xml).toContain('<description>Plain &amp; clean excerpt</description>');
  expect(xml).toContain('<pubDate>');
  for (const secret of ['Private Journal', 'Secret title', 'private-feed', 'readAt']) {
    expect(xml).not.toContain(secret);
    expect(html).not.toContain(secret);
  }
});
