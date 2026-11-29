import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { render } from 'svelte/server';
import type { ComponentProps } from 'svelte';
import ReaderPage from '../src/routes/read/[id]/+page.svelte';
import HomePage from '../src/routes/+page.svelte';
import { extractArticle } from '../src/lib/server/extract';

it('renders the private reading view with escaped text and publisher images', () => {
  const source = readFileSync(new URL('./fixtures/article.html', import.meta.url), 'utf8');
  const content = extractArticle(source, 'https://publisher.example/story');
  const article = { id: 'a'.repeat(64), feedId: 'feed', publication: 'Publisher', title: 'A <thoughtful> essay', url: 'https://publisher.example/story', publishedAt: '2026-11-29T00:00:00Z', firstSeenAt: '2026-11-29T00:00:00Z', excerpt: '', accent: '#285540', isRead: false };
  const data = { article, reading: { content, stale: false } } as ComponentProps<typeof ReaderPage>['data'];
  const html = render(ReaderPage, { props: { data } }).body;
  expect(html).toContain('Opening paragraph');
  expect(html).toContain('https://publisher.example/images/street.jpg');
  expect(html).toContain('Open original');
  expect(html).toContain('A &lt;thoughtful> essay');
  expect(html).not.toContain('<thoughtful>');
  expect(html).not.toContain('<script>alert');
  expect(html).not.toContain('http://localhost/private.jpg');
});
it('offers the in-page reader and a per-feed accent in the article list', () => {
  const article = { id: 'a'.repeat(64), feedId: 'feed', publication: 'Publisher', title: 'Story', url: 'https://publisher.example/story', publishedAt: null, firstSeenAt: '2026-11-29T00:00:00Z', excerpt: '', accent: '#285540', isRead: false };
  const data = { articles: [article], feeds: [{ id: 'feed', name: 'Publisher' }], publication: '', unread: false, issues: [] } as ComponentProps<typeof HomePage>['data'];
  const html = render(HomePage, { props: { data } }).body;
  expect(html).toContain('/read/' + article.id);
  expect(html).toContain('--feed-accent:#285540');
});
