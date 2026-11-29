import { expect, it } from 'vitest';
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import Layout from '../src/routes/+layout.svelte';

it('does not render a loading message alongside completed page content', () => {
  const children = createRawSnippet(() => ({ render: () => '<h1>Ready</h1>' }));
  const html = render(Layout, { props: { children } }).body;
  expect(html).toContain('Ready');
  expect(html).not.toContain('Loading…');
});
