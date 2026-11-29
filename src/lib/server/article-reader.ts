import type { Article } from './model';
import type { ReaderContent } from './extract';
import { extractArticle } from './extract';
import { fetchArticleHtml } from './fetch';
import { readReaderContent, writeReaderContent } from './store';

const FRESH_MS = 24 * 60 * 60_000;
export async function loadReaderContent(article: Article, force = false): Promise<{ content: ReaderContent | null; stale: boolean }> {
  const cached = await readReaderContent(article.id);
  const usable = cached?.sourceUrl === article.url ? cached : null;
  if (!force && usable && Date.now() - Date.parse(usable.fetchedAt) < FRESH_MS) return { content: usable.content, stale: false };
  try {
    const { html, url } = await fetchArticleHtml(article.url);
    const content = extractArticle(html, url);
    if (!content) throw new Error('Article extraction failed');
    try { await writeReaderContent(article.id, { sourceUrl: article.url, fetchedAt: new Date().toISOString(), content }); } catch { /* keep the readable response */ }
    return { content, stale: false };
  } catch {
    return { content: usable?.content ?? null, stale: Boolean(usable?.content) };
  }
}
