import type { PageServerLoad } from './$types';
import { readConfig, readMarkers } from '#lib/server/store.ts';
import { loadFeeds } from '#lib/server/reader.ts';
import { feedAccent, markerKey, selectArticles } from '#lib/server/model.ts';
export const load: PageServerLoad = async ({ url }) => {
  const { config } = await readConfig();
  const visible = config.feeds.filter((f) => f.showInReader);
  const snapshots = await loadFeeds(visible);
  const publication = url.searchParams.get('publication') ?? '';
  const unread = url.searchParams.get('view') === 'unread';
  const all = selectArticles(config.feeds, snapshots, 'reader');
  const matches = all.filter((a) => !publication || a.feedId === publication);
  const read = await readMarkers(matches);
  const articles = matches.filter((a) => !unread || !read.has(markerKey(a))).slice(0, 100).map((a) => ({ ...a, isRead: read.has(markerKey(a)), accent: feedAccent(a.feedId) }));
  return { articles, feeds: visible.map(({ id, name }) => ({ id, name })), publication, unread, issues: snapshots.filter((s) => s.error).map((s) => ({ feedId: s.feedId, stale: s.articles.length > 0 })) };
};
