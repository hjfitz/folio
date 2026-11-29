import type { PageServerLoad } from './$types';
import { readConfig } from '#lib/server/store.ts';
import { loadFeeds } from '#lib/server/reader.ts';
import { selectArticles } from '#lib/server/model.ts';
export const load: PageServerLoad = async () => {
  const { config } = await readConfig();
  const feeds = config.feeds.filter((f) => f.includeInDigest);
  const snapshots = await loadFeeds(feeds);
  return { articles: selectArticles(feeds, snapshots, 'digest').map(({ title, publication, url, publishedAt, firstSeenAt, excerpt }) => ({ title, publication, url, date: publishedAt ?? firstSeenAt, excerpt })) };
};
