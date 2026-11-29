import { timingSafeEqual } from 'node:crypto';
import type { Handle } from '@sveltejs/kit/hooks';
function equal(a: string, b: string): boolean { const x = Uint8Array.from(Buffer.from(a)); const y = Uint8Array.from(Buffer.from(b)); return x.length === y.length && timingSafeEqual(x, y); }
export const handle: Handle = async ({ event, resolve }) => {
  const publicRoute = event.url.pathname === '/digest' || event.url.pathname === '/digest/' || event.url.pathname === '/digest.xml';
  if (publicRoute) { const response = await resolve(event); response.headers.set('Cache-Control', 'public, max-age=300'); return response; }
  const user = process.env.READER_USERNAME; const password = process.env.READER_PASSWORD;
  const auth = event.request.headers.get('authorization') ?? '';
  let valid = false;
  if (user && password && auth.startsWith('Basic ')) {
    try { const decoded = Buffer.from(auth.slice(6), 'base64').toString('utf8'); const colon = decoded.indexOf(':'); valid = colon >= 0 && equal(decoded.slice(0, colon), user) && equal(decoded.slice(colon + 1), password); } catch { /* invalid */ }
  }
  if (!valid) return new Response('Authentication required', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="Folio"', 'Cache-Control': 'private, no-store' } });
  event.locals.authenticated = true;
  if (!['GET', 'HEAD', 'OPTIONS'].includes(event.request.method)) {
    const origin = event.request.headers.get('origin');
    if (!origin || origin !== event.url.origin) return new Response('Invalid origin', { status: 403, headers: { 'Cache-Control': 'private, no-store' } });
  }
  const response = await resolve(event); response.headers.set('Cache-Control', 'private, no-store'); return response;
};
