import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { normalUrl } from './model';

function publicIp(ip: string): boolean {
  if (ip.includes(':')) {
    const value = ip.toLowerCase();
    return !/^(::|::1$|fc|fd|fe[89ab]|ff|2001:db8)/.test(value) && !value.startsWith('::ffff:');
  }
  const n = ip.split('.').map(Number);
  return !(n[0] === 0 || n[0] === 10 || n[0] === 127 || n[0] >= 224 || (n[0] === 100 && n[1] >= 64 && n[1] <= 127) || (n[0] === 169 && n[1] === 254) || (n[0] === 172 && n[1] >= 16 && n[1] <= 31) || (n[0] === 192 && n[1] === 168) || (n[0] === 192 && n[1] === 0) || (n[0] === 198 && [18, 19].includes(n[1])));
}
export async function validateFeedUrl(input: string): Promise<string> {
  const safe = normalUrl(input);
  if (!safe) throw new Error('Use an HTTP or HTTPS URL without credentials');
  const url = new URL(safe);
  if (url.port && !['80', '443'].includes(url.port)) throw new Error('Only standard HTTP and HTTPS ports are allowed');
  if (url.hostname === 'localhost' || url.hostname.endsWith('.local') || url.hostname.endsWith('.internal')) throw new Error('Local feed addresses are not allowed');
  const addresses = isIP(url.hostname) ? [{ address: url.hostname }] : await lookup(url.hostname, { all: true });
  if (!addresses.length || addresses.some((a) => !publicIp(a.address))) throw new Error('Feed address is not public');
  return safe;
}
export async function fetchXml(input: string): Promise<string> {
  let url = input;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    for (let n = 0; n < 4; n++) {
      url = await validateFeedUrl(url);
      const response = await fetch(url, { redirect: 'manual', signal: controller.signal, headers: { accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*;q=0.2', 'user-agent': 'Folio RSS Reader/1.0' } });
      if (response.status >= 300 && response.status < 400) { const location = response.headers.get('location'); if (!location) throw new Error('Invalid redirect'); url = new URL(location, url).href; continue; }
      if (!response.ok) throw new Error(`Feed returned HTTP ${response.status}`);
      if (Number(response.headers.get('content-length')) > 2_000_000) throw new Error('Feed is too large');
      if (!response.body) throw new Error('Empty feed');
      const reader = response.body.getReader(); const chunks: Uint8Array[] = []; let size = 0;
      while (true) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > 2_000_000) { await reader.cancel(); throw new Error('Feed is too large'); } chunks.push(value); }
      return new TextDecoder().decode(Buffer.concat(chunks));
    }
    throw new Error('Too many redirects');
  } finally { clearTimeout(timeout); }
}
