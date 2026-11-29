import type { PageServerLoad } from './$types';
import { getDigestArticles } from '#lib/server/digest.ts';

export const load: PageServerLoad = async () => ({
  articles: (await getDigestArticles()).map(({ id, title, publication, url, publishedAt, firstSeenAt, excerpt }) => ({
    id, title, publication, url, date: publishedAt ?? firstSeenAt, excerpt
  }))
});
