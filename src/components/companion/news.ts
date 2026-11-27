/**
 * Today's paper for Vesper: the site's own /news.json (a cached server function that reads RSS feeds, src/lib/server/news.ts).
 * Same-origin only; one fetch per page, cached. Nothing about the visitor is sent.
 */
import { validNews, type NewsItem } from '../../lib/news';

let cached: Promise<NewsItem[]> | null = null;

export function loadNews(): Promise<NewsItem[]> {
  cached ??= fetch('/news.json', { credentials: 'omit' })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => validNews(d))
    .catch(() => []);
  return cached;
}
