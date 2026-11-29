import { describe, expect, it, vi } from 'vitest';
process.env.READER_USERNAME = 'reader'; process.env.READER_PASSWORD = 'secret';
import { handle } from '../src/hooks.server';
function event(url: string, method = 'GET', headers: Record<string, string> = {}) {
  return { url: new URL(url), request: new Request(url, { method, headers }), locals: {} } as Parameters<typeof handle>[0]['event'];
}
const resolve = async () => new Response('ok');
describe('route protection', () => {
  it('challenges private reads and writes', async () => {
    expect((await handle({ event: event('https://folio.test/'), resolve })).status).toBe(401);
    expect((await handle({ event: event('https://folio.test/api/read', 'POST'), resolve })).status).toBe(401);
    expect((await handle({ event: event('https://folio.test/read/' + 'a'.repeat(64)), resolve })).status).toBe(401);
  });
  it('rejects authenticated cross-origin writes', async () => {
    const auth = 'Basic ' + Buffer.from('reader:secret').toString('base64');
    expect((await handle({ event: event('https://folio.test/api/read', 'POST', { authorization: auth, origin: 'https://other.test' }), resolve })).status).toBe(403);
    expect((await handle({ event: event('https://folio.test/api/read', 'POST', { authorization: auth, origin: 'https://folio.test' }), resolve })).status).toBe(200);
  });
  it('serves digest publicly without shared private data', async () => {
    const response = await handle({ event: event('https://folio.test/digest'), resolve });
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toContain('public');
    const rss = await handle({ event: event('https://folio.test/digest.xml'), resolve });
    expect(rss.status).toBe(200);
    expect(rss.headers.get('cache-control')).toContain('public');
  });
});
