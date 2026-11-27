/**
 * /news.json: Vesper's newspaper, built from a few cyber/tech RSS feeds at BUILD time (src/lib/news.ts).
 * Visitors only ever fetch this same-origin file. A feed that is down or slow is skipped; if every feed
 * fails the file just has no items and Vesper says the paper didn't come.
 */
import type { APIRoute } from 'astro';
import { FEEDS, frontPage, parseFeed, type NewsFile, type NewsItem } from '../lib/news';

export const prerender = true;

async function grab(url: string, source: string, site: string): Promise<NewsItem[]> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      headers: { 'user-agent': 'portfolio-news-build/1.0 (+static site, daily)', accept: 'application/rss+xml, application/xml, text/xml' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    // feeds are UTF-8; some servers label them latin-1, which garbles quotes (UKâ€™s), so decode as UTF-8
    return parseFeed(new TextDecoder('utf-8').decode(await res.arrayBuffer()), source, site).slice(0, 15);
  } catch (e) {
    console.warn(`[news] ${source}: skipped (${e instanceof Error ? e.message : String(e)})`);
    return [];
  }
}

export const GET: APIRoute = async () => {
  const all = (await Promise.all(FEEDS.map((f) => grab(f.url, f.source, f.site)))).flat();
  const now = Date.now();
  const body: NewsFile = { updated: new Date(now).toISOString(), items: frontPage(all, now, 8) };
  console.log(`[news] ${body.items.length} headlines from ${new Set(body.items.map((i) => i.source)).size} sources`);
  return new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json; charset=utf-8' } });
};
