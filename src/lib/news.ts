/**
 * Vesper's newspaper (Phase 7 round 2, owner): day-to-day cyber and tech headlines.
 *
 * Privacy + CSP: visitors' browsers never call a news site. The feeds are fetched by the server (Phase 8: a
 * Vercel function, src/pages/news.json.ts + src/lib/server/news.ts, CDN-cached for an hour) and served as the
 * site's own /news.json, so `connect-src 'self'` holds and no third party sees a visitor.
 * Headlines are shown with textContent, links only if they're https.
 */

export interface Feed {
  source: string;
  url: string;
  /** Security review (Phase 7): article links must stay on this site, so a hijacked feed can't send people elsewhere. */
  site: string;
}

export const FEEDS: readonly Feed[] = [
  { source: 'BleepingComputer', url: 'https://www.bleepingcomputer.com/feed/', site: 'bleepingcomputer.com' },
  { source: 'The Hacker News', url: 'https://feeds.feedburner.com/TheHackersNews', site: 'thehackernews.com' },
  { source: 'The Record', url: 'https://therecord.media/feed', site: 'therecord.media' },
  { source: 'Krebs on Security', url: 'https://krebsonsecurity.com/feed/', site: 'krebsonsecurity.com' },
  { source: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/technology-lab', site: 'arstechnica.com' },
];

export interface NewsItem {
  title: string;
  link: string;
  source: string;
  /** ISO date, or '' when the feed didn't give a usable one. */
  date: string;
}

export interface NewsFile {
  updated: string;
  items: NewsItem[];
}

const MAX_TITLE = 160;

export function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => safeChar(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => safeChar(parseInt(d, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

function safeChar(n: number): string {
  return Number.isFinite(n) && n > 31 && n < 0x110000 ? String.fromCodePoint(n) : ' ';
}

/** Plain text: CDATA unwrapped, tags dropped, entities decoded, whitespace collapsed, length capped. */
export function cleanText(raw: string): string {
  const s = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  const text = decodeEntities(s.replace(/<[^>]*>/g, ' ')).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return text.length > MAX_TITLE ? `${text.slice(0, MAX_TITLE - 1).trimEnd()}…` : text;
}

const tag = (block: string, name: string): string | null => {
  const m = new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, 'i').exec(block);
  return m ? m[1]! : null;
};

/** Only absolute https links, nothing else. */
export function safeLink(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const s = cleanText(raw);
  try {
    const u = new URL(s);
    return u.protocol === 'https:' ? u.href : null;
  } catch {
    return null;
  }
}

/** True when `link` is on `site` itself or one of its subdomains. */
export function onSite(link: string, site: string): boolean {
  try {
    const h = new URL(link).hostname.toLowerCase();
    const s = site.toLowerCase();
    return h === s || h.endsWith(`.${s}`);
  } catch {
    return false;
  }
}

/**
 * Ads dressed as headlines (owner, Phase 8: "filter sponsored news"). BleepingComputer marks sponsored articles
 * with an author "Sponsored by …"; deal posts and webinars give themselves away in the title. Real news that only
 * mentions Black Friday ("Black Friday scams…") is kept: only offers are dropped.
 */
const PROMO_TITLE = [
  /\b\d{1,3}\s?%\s*off\b/i,
  /\bsave\s+(up\s+to\s+)?(\d{1,3}\s?%|[$€£₹]\s?\d)/i,
  /\b(black\s+friday|cyber\s+monday|prime\s+day|holiday|christmas)\s+(deals?|sale|offers?)\b/i,
  /\bdeals?\s*:/i,
  /\blifetime\s+(license|licence|subscription|access)\b/i,
  /\b(sponsored|webinar|coupon|giveaway|promo\s+code)\b/i,
];

export function isPromo(title: string, author = ''): boolean {
  if (/\bsponsored\b/i.test(author)) return true;
  return PROMO_TITLE.some((re) => re.test(title));
}

/** RSS <item> or Atom <entry> → news items. Junk in, nothing out. With `site`, off-site links are dropped; ads too. */
export function parseFeed(xml: string, source: string, site?: string): NewsItem[] {
  const out: NewsItem[] = [];
  const blocks = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? xml.match(/<entry\b[\s\S]*?<\/entry>/gi) ?? [];
  for (const b of blocks) {
    const title = cleanText(tag(b, 'title') ?? '');
    const atomHref = /<link\b[^>]*\bhref=["']([^"']+)["'][^>]*>/i.exec(b)?.[1];
    const link = safeLink(tag(b, 'link') || atomHref || tag(b, 'guid'));
    const when = tag(b, 'pubDate') ?? tag(b, 'published') ?? tag(b, 'updated') ?? tag(b, 'dc:date');
    const t = when ? Date.parse(cleanText(when)) : NaN;
    const author = cleanText(tag(b, 'dc:creator') ?? tag(b, 'author') ?? '');
    if (!title || !link || (site && !onSite(link, site))) continue;
    if (isPromo(title, author)) continue;
    out.push({ title, link, source, date: Number.isFinite(t) ? new Date(t).toISOString() : '' });
  }
  return out;
}

/**
 * The front page: newest first, round-robin across sources so one site can't fill it, duplicates dropped.
 * Prefers the last 72 hours; falls back to the newest there is.
 */
export function frontPage(items: NewsItem[], now: number, n = 8): NewsItem[] {
  const seen = new Set<string>();
  const unique = items.filter((i) => {
    const k = i.title.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const fresh = unique.filter((i) => i.date && now - Date.parse(i.date) < 72 * 3600_000 && Date.parse(i.date) <= now + 3600_000);
  const pool = (fresh.length >= 3 ? fresh : unique).slice().sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
  const bySource = new Map<string, NewsItem[]>();
  for (const i of pool) bySource.set(i.source, [...(bySource.get(i.source) ?? []), i]);
  const out: NewsItem[] = [];
  while (out.length < n && [...bySource.values()].some((l) => l.length)) {
    for (const l of bySource.values()) {
      const next = l.shift();
      if (next && out.length < n) out.push(next);
    }
  }
  return out;
}

/** "today" / "yesterday" / "3 days ago", from the visitor's own clock. */
export function ago(iso: string, now: number): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return 'recently';
  const day = (d: number) => {
    const x = new Date(d);
    return Date.UTC(x.getFullYear(), x.getMonth(), x.getDate());
  };
  const days = Math.round((day(now) - day(t)) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}

/** A /news.json someone hand-edited or a broken deploy can't inject anything odd. */
export function validNews(data: unknown): NewsItem[] {
  const items = (data as Partial<NewsFile> | null)?.items;
  if (!Array.isArray(items)) return [];
  return items
    .filter((i): i is NewsItem => !!i && typeof i.title === 'string' && typeof i.link === 'string' && typeof i.source === 'string')
    .map((i) => ({ title: cleanText(i.title), link: safeLink(i.link) ?? '', source: cleanText(i.source), date: typeof i.date === 'string' ? i.date : '' }))
    .filter((i) => i.title && i.link);
}
