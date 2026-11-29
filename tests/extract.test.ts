import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { extractArticle } from '../src/lib/server/extract';
import { safeDisplayUrl } from '../src/lib/server/fetch';
const html = readFileSync(new URL('./fixtures/article.html', import.meta.url), 'utf8');
it('extracts readable text, links, and images without publisher markup or local resources', () => {
  const result = extractArticle(html, 'https://publisher.example/story');
  expect(result).not.toBeNull();
  const text = JSON.stringify(result);
  expect(text).toContain('Opening paragraph');
  expect(text).toContain('https://publisher.example/sources');
  expect(text).toContain('https://publisher.example/images/street.jpg');
  expect(text).toContain('Street at dusk');
  expect(text).not.toContain('localhost');
  expect(text).not.toContain('alert(');
  expect(text).not.toContain('Subscribe to everything');
});
it('rejects unsafe display URL schemes and local hosts', () => {
  expect(safeDisplayUrl('javascript:alert(1)', 'https://example.com')).toBeNull();
  expect(safeDisplayUrl('http://127.0.0.1/a', 'https://example.com')).toBeNull();
  expect(safeDisplayUrl('//cdn.example.com/image.jpg', 'https://example.com')).toBe('https://cdn.example.com/image.jpg');
});
