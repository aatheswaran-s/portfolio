/**
 * Server side of Vesper's newspaper (Phase 8 part 2): /news.json is a Vercel function now, fetched per request
 * and cached by Vercel's CDN, instead of being built once a day. Visitors still only ever call the site's own
 * /news.json; the feeds are fetched by the server (connect-src 'self' holds, no third party sees a visitor).
 *
 * Budget: Vercel Hobby functions get ~10s. Feeds are fetched in parallel with a per-feed timeout of 5s, so the
 * whole thing answers in about 5s at worst. A feed that is slow, down or garbled is just skipped.
 */
import { FEEDS, frontPage, parseFeed, type Feed, type NewsFile, type NewsItem } from '../news';

export const FEED_TIMEOUT_MS = 5000;
/** A good paper is cached for an hour and may be served stale for a day while it refreshes. */
export const CACHE_GOOD = 'public, s-maxage=3600, stale-while-revalidate=86400';
/** An empty paper (every feed failed) is cached briefly, so the next visitor gets a retry soon. */
export const CACHE_EMPTY = 'public, s-maxage=300, stale-while-revalidate=600';

type FetchFn = (url: string, init: RequestInit) => Promise<Response>;

/** One feed → its items, or [] on any failure. Off-site links are dropped by parseFeed (security review, Phase 7). */
export async function grabFeed(feed: Feed, fetchFn: FetchFn, timeoutMs = FEED_TIMEOUT_MS): Promise<NewsItem[]> {
  try {
    const res = await fetchFn(feed.url, {
      signal: AbortSignal.timeout(timeoutMs),
      // a generic client name, nothing about the owner or the visitor
      headers: { 'user-agent': 'portfolio-news/1.0', accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml' },
      redirect: 'follow',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    // feeds are UTF-8; some servers label them latin-1, which garbles quotes, so decode as UTF-8
    const xml = new TextDecoder('utf-8').decode(await res.arrayBuffer());
    return parseFeed(xml, feed.source, feed.site).slice(0, 15);
  } catch (e) {
    console.warn(`[news] ${feed.source}: skipped (${e instanceof Error ? e.name : 'error'})`);
    return [];
  }
}

/** Every feed in parallel → the front page. Never throws. */
export async function collectNews(fetchFn: FetchFn, now: number, feeds: readonly Feed[] = FEEDS, timeoutMs = FEED_TIMEOUT_MS): Promise<NewsFile> {
  const all = (await Promise.all(feeds.map((f) => grabFeed(f, fetchFn, timeoutMs)))).flat();
  return { updated: new Date(now).toISOString(), items: frontPage(all, now, 8) };
}

/** The HTTP answer for /news.json. */
export async function newsResponse(fetchFn: FetchFn, now = Date.now()): Promise<Response> {
  let body: NewsFile;
  try {
    body = await collectNews(fetchFn, now);
  } catch {
    body = { updated: new Date(now).toISOString(), items: [] };
  }
  return new Response(JSON.stringify(body), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': body.items.length ? CACHE_GOOD : CACHE_EMPTY,
    },
  });
}
