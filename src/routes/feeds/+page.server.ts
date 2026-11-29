import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { randomUUID } from 'node:crypto';
import { readConfig, writeConfig } from '#lib/server/store.ts';
import { loadFeeds } from '#lib/server/reader.ts';
import { validateFeedUrl } from '#lib/server/fetch.ts';
import type { Feed } from '#lib/server/model.ts';
export const load: PageServerLoad = async () => {
  const { config, etag } = await readConfig();
  const snapshots = await loadFeeds(config.feeds);
  return { feeds: config.feeds.map((feed) => ({ ...feed, snapshot: snapshots.find((s) => s.feedId === feed.id) ?? null })), etag: etag ?? '' };
};
export const actions: Actions = {
  save: async ({ request }) => {
    const form = await request.formData(); const id = String(form.get('id') ?? ''); const name = String(form.get('name') ?? '').trim(); const rawUrl = String(form.get('url') ?? '').trim();
    if (!name || name.length > 120 || !rawUrl) return fail(400, { message: 'Enter a publication name and feed URL.' });
    let url: string;
    try { url = await validateFeedUrl(rawUrl); } catch { return fail(400, { message: 'Enter a public HTTP or HTTPS feed URL.' }); }
    const { config, etag } = await readConfig();
    if ((etag ?? '') !== String(form.get('etag') ?? '')) return fail(409, { message: 'Feed settings changed in another tab. Reload and try again.' });
    if (config.feeds.some((f) => f.url === url && f.id !== id)) return fail(400, { message: 'This feed is already in your collection.' });
    const existing = config.feeds.find((f) => f.id === id);
    const feed: Feed = { id: existing?.id ?? randomUUID(), name, url, showInReader: form.has('showInReader'), includeInDigest: form.has('includeInDigest') };
    const feeds = existing ? config.feeds.map((f) => f.id === id ? feed : f) : [...config.feeds, feed];
    if (!await writeConfig({ feeds }, etag)) return fail(409, { message: 'Feed settings changed in another tab. Reload and try again.' });
    return { message: 'Feed saved.' };
  },
  refresh: async ({ request }) => {
    const form = await request.formData(); const id = String(form.get('id') ?? '');
    const { config } = await readConfig(); const feed = config.feeds.find((f) => f.id === id);
    if (!feed) return fail(404, { message: 'Feed not found.' });
    await loadFeeds([feed], id); return { message: 'Feed checked.' };
  },
  remove: async ({ request }) => {
    const form = await request.formData(); const id = String(form.get('id') ?? '');
    const { config, etag } = await readConfig();
    if ((etag ?? '') !== String(form.get('etag') ?? '')) return fail(409, { message: 'Feed settings changed in another tab. Reload and try again.' });
    if (!await writeConfig({ feeds: config.feeds.filter((f) => f.id !== id) }, etag)) return fail(409, { message: 'Feed settings changed in another tab. Reload and try again.' });
    return { message: 'Feed removed.' };
  }
};
