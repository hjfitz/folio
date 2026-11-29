import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { feedAccent, markerKey } from '#lib/server/model.ts';
import { readConfig, readMarkers, readSnapshot } from '#lib/server/store.ts';
import { loadReaderContent } from '#lib/server/article-reader.ts';

export const load: PageServerLoad = async ({ params, url }) => {
  if (!/^[a-f0-9]{64}$/.test(params.id)) error(404, 'Article not found');
  const { config } = await readConfig();
  for (const feed of config.feeds.filter((item) => item.showInReader)) {
    const article = (await readSnapshot(feed.id))?.articles.find((item) => item.id === params.id);
    if (!article) continue;
    const [reading, markers] = await Promise.all([
      loadReaderContent(article, url.searchParams.get('refresh') === '1'),
      readMarkers([article])
    ]);
    return { article: { ...article, accent: feedAccent(article.feedId), isRead: markers.has(markerKey(article)) }, reading };
  }
  error(404, 'Article not found');
};
