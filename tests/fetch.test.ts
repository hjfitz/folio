import { afterEach, expect, it, vi } from 'vitest';
import { fetchArticleHtml } from '../src/lib/server/fetch';
afterEach(() => vi.unstubAllGlobals());
it('rejects an article redirect into a private network', async () => {
  const request = vi.fn().mockResolvedValue(new Response('', { status: 302, headers: { location: 'http://127.0.0.1/private' } }));
  vi.stubGlobal('fetch', request);
  await expect(fetchArticleHtml('https://8.8.8.8/story')).rejects.toThrow('Feed address is not public');
  expect(request).toHaveBeenCalledOnce();
});
it('bounds article response size and accepts an HTML page', async () => {
  const request = vi.fn()
    .mockResolvedValueOnce(new Response('<html></html>', { headers: { 'content-type': 'text/html', 'content-length': '3000001' } }))
    .mockResolvedValueOnce(new Response('<html>Story</html>', { headers: { 'content-type': 'text/html; charset=utf-8' } }));
  vi.stubGlobal('fetch', request);
  await expect(fetchArticleHtml('https://8.8.8.8/story')).rejects.toThrow('Response is too large');
  await expect(fetchArticleHtml('https://8.8.8.8/story')).resolves.toEqual({ html: '<html>Story</html>', url: 'https://8.8.8.8/story' });
});
