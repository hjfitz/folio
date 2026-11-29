import { readConfig } from './store';
import { loadFeeds } from './reader';
import { selectArticles } from './model';

export async function getDigestArticles() {
  const { config } = await readConfig();
  const feeds = config.feeds.filter((feed) => feed.includeInDigest);
  const snapshots = await loadFeeds(feeds);
  return selectArticles(feeds, snapshots, 'digest');
}
