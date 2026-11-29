import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { readConfig, readSnapshot, setRead } from '#lib/server/store.ts';
export const POST: RequestHandler = async ({ request }) => {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.id !== 'string' || !/^[a-f0-9]{64}$/.test(body.id) || typeof body.read !== 'boolean') error(400, 'Invalid request');
  const { config } = await readConfig();
  for (const feed of config.feeds.filter((f) => f.showInReader)) {
    const article = (await readSnapshot(feed.id))?.articles.find((a) => a.id === body.id);
    if (article) { await setRead(article, body.read); return json({ ok: true }); }
  }
  error(404, 'Article not found');
};
