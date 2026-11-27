/** Phase 8 part 2: the two Vercel functions (/news.json, /api/message), the rate limit, and the header routes. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CACHE_EMPTY, CACHE_GOOD, collectNews, grabFeed, newsResponse } from '../src/lib/server/news';
import { composeEmail, handleMessage, MAX_BODY_BYTES, RESEND_URL, type MessageDeps } from '../src/lib/server/message';
import { RateLimiter } from '../src/lib/server/rateLimit';
import { sourceToSrc, withHeaderRoutes } from '../src/lib/vercelHeaders';

afterEach(() => vi.restoreAllMocks());

const NOW = Date.parse('2026-11-27T12:00:00Z');
const rss = (items: string) => `<?xml version="1.0"?><rss><channel>${items}</channel></rss>`;
const item = (title: string, link: string, date = 'Fri, 27 Nov 2026 08:00:00 GMT') =>
  `<item><title>${title}</title><link>${link}</link><pubDate>${date}</pubDate></item>`;
const ok = (body: string) => new Response(body, { status: 200 });

describe('/news.json function', () => {
  const feedA = { source: 'A', url: 'https://a.example/feed', site: 'a.example' };
  const feedB = { source: 'B', url: 'https://b.example/feed', site: 'b.example' };

  it('drops links that leave the feed’s own site (a hijacked feed can’t redirect people)', async () => {
    const xml = rss(item('Real', 'https://a.example/1') + item('Hijack', 'https://evil.example/x') + item('Sub', 'https://news.a.example/2'));
    const items = await grabFeed(feedA, async () => ok(xml));
    expect(items.map((i) => i.title)).toEqual(['Real', 'Sub']);
  });

  it('a feed that errors, times out or answers 500 is skipped, the rest still print', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fetchFn = async (url: string) => {
      if (url.includes('a.example')) throw new DOMException('timed out', 'TimeoutError');
      return ok(rss(item('From B', 'https://b.example/1') + item('Also B', 'https://b.example/2') + item('More B', 'https://b.example/3')));
    };
    const paper = await collectNews(fetchFn, NOW, [feedA, feedB]);
    expect(paper.items.map((i) => i.source)).toEqual(['B', 'B', 'B']);
    expect(await grabFeed(feedA, async () => new Response('no', { status: 500 }))).toEqual([]);
  });

  it('passes a per-feed timeout signal', async () => {
    let signal: AbortSignal | undefined;
    await grabFeed(feedA, async (_u, init) => {
      signal = init.signal ?? undefined;
      return ok(rss(''));
    });
    expect(signal).toBeInstanceOf(AbortSignal);
  });

  it('caches a good paper for an hour, an empty one only briefly', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const good = await newsResponse(async () => ok(rss(item('Fresh', 'https://bleepingcomputer.com/x'))), NOW);
    expect(good.headers.get('cache-control')).toBe(CACHE_GOOD);
    expect(CACHE_GOOD).toContain('s-maxage=3600');
    expect(CACHE_GOOD).toContain('stale-while-revalidate=86400');
    const empty = await newsResponse(async () => {
      throw new Error('offline');
    }, NOW);
    expect(empty.status).toBe(200);
    expect(empty.headers.get('cache-control')).toBe(CACHE_EMPTY);
    expect(JSON.parse(await empty.text()).items).toEqual([]);
  });
});

describe('sponsored news is filtered out (owner, Phase 8)', () => {
  it('drops deals, webinars and sponsored articles; keeps real news about Black Friday', async () => {
    const { isPromo, parseFeed } = await import('../src/lib/news');
    for (const ad of [
      'Malwarebytes Antivirus: Get 50% off during Black Friday 2026',
      'NordVPN Black Friday Deal: Get 78% off VPN plans in 2026',
      'Save up to 60% on Microsoft Office lifetime license',
      'Hackers Found a Way Around GitHub SHA Pinning. This Webinar Explains How to Close the Gap',
    ]) expect(isPromo(ad), ad).toBe(true);
    expect(isPromo("Your Firewall Isn't Enough: The Hidden Risk of Unmanaged VMs", 'Sponsored by ISPsystem')).toBe(true);
    for (const news of [
      'Black Friday scams surge as fake shops steal card data',
      'Clearview strikes deal with regulators over biometric data',
      'Hackers offer stolen data for sale after 1Password breach',
      'Microsoft pushes emergency hotpatch to fix Windows Server crashes',
    ]) expect(isPromo(news, 'Sergiu Gatlan'), news).toBe(false);
    const xml = rss(
      item('Real news', 'https://a.example/1') +
        '<item><title>Unmanaged VMs</title><link>https://a.example/2</link><dc:creator><![CDATA[Sponsored by X]]></dc:creator></item>',
    );
    expect(parseFeed(xml, 'A', 'a.example').map((i) => i.title)).toEqual(['Real news']);
  });
});

describe('rate limiter', () => {
  it('one message a minute per IP, then free again', () => {
    const rl = new RateLimiter(60_000);
    expect(rl.take('1.2.3.4', NOW)).toBe(true);
    expect(rl.take('1.2.3.4', NOW + 30_000)).toBe(false);
    expect(rl.take('5.6.7.8', NOW + 30_000)).toBe(true);
    expect(rl.take('1.2.3.4', NOW + 60_001)).toBe(true);
  });

  it('forgets everyone after the window (nothing kept long-term)', () => {
    const rl = new RateLimiter(60_000);
    rl.take('1.2.3.4', NOW);
    rl.take('5.6.7.8', NOW);
    expect(rl.size(NOW)).toBe(2);
    expect(rl.size(NOW + 60_001)).toBe(0);
  });

  it('never keeps the raw IP', () => {
    const rl = new RateLimiter();
    rl.take('203.0.113.9', NOW);
    expect(JSON.stringify([...(rl as unknown as { until: Map<string, number> }).until.keys()])).not.toContain('203.0.113.9');
  });

  it('an overall cap protects the email quota', () => {
    const rl = new RateLimiter(60_000, 3, 600_000);
    expect([1, 2, 3, 4].map((n) => rl.take(`10.0.0.${n}`, NOW))).toEqual([true, true, true, false]);
  });
});

describe('/api/message function', () => {
  const req = (body: unknown, headers: Record<string, string> = {}) =>
    new Request('https://site.example/api/message', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://site.example', ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    });
  const setup = (over: Partial<MessageDeps> = {}) => {
    const sent: { url: string; init: RequestInit }[] = [];
    const deps: MessageDeps = {
      ip: '198.51.100.7',
      env: { RESEND_API_KEY: 're_test' },
      fallbackTo: 'owner@example.com',
      limiter: new RateLimiter(),
      fetchFn: async (url, init) => {
        sent.push({ url, init });
        return new Response('{"id":"1"}', { status: 200 });
      },
      now: NOW,
      ...over,
    };
    return { deps, sent };
  };
  const good = { name: 'Ana', email: 'ana@example.com', message: 'loved the case files' };

  it('delivers what was typed, and nothing else, to the owner', async () => {
    const { deps, sent } = setup();
    const res = await handleMessage(req(good), deps);
    expect(res.status).toBe(200);
    expect(sent).toHaveLength(1);
    expect(sent[0]!.url).toBe(RESEND_URL);
    expect((sent[0]!.init.headers as Record<string, string>).authorization).toBe('Bearer re_test');
    const mail = JSON.parse(String(sent[0]!.init.body));
    expect(mail.to).toEqual(['owner@example.com']);
    expect(mail.reply_to).toBe('ana@example.com');
    expect(mail.text).toContain('loved the case files');
    // golden rule: no IP, no browser details in what is sent
    expect(JSON.stringify(mail)).not.toContain('198.51.100.7');
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('anonymous: no reply_to, an anonymous subject', async () => {
    const { deps, sent } = setup();
    await handleMessage(req({ message: 'an anonymous tip' }), deps);
    const mail = JSON.parse(String(sent[0]!.init.body));
    expect(mail.reply_to).toBeUndefined();
    expect(mail.subject).toBe('Portfolio message (anonymous)');
  });

  it('honeypot: pretends success, sends nothing', async () => {
    const { deps, sent } = setup();
    const res = await handleMessage(req({ message: 'buy now buy now', website: 'spam.example' }), deps);
    expect(res.status).toBe(200);
    expect(sent).toHaveLength(0);
  });

  it('400 for bad input, without sending', async () => {
    const { deps, sent } = setup();
    for (const body of [{ message: 'hi' }, { email: 'nope', message: 'hello there' }, 'not json', '[1,2]', 'null', { message: 42 }]) {
      expect((await handleMessage(req(body), deps)).status).toBe(400);
    }
    expect(sent).toHaveLength(0);
  });

  it('refuses other sites, non-JSON and oversized bodies', async () => {
    const { deps, sent } = setup();
    expect((await handleMessage(req(good, { origin: 'https://evil.example' }), deps)).status).toBe(403);
    expect((await handleMessage(req(good, { 'sec-fetch-site': 'cross-site' }), deps)).status).toBe(403);
    expect((await handleMessage(req(good, { 'content-type': 'text/plain' }), deps)).status).toBe(415);
    expect((await handleMessage(req({ message: 'x'.repeat(MAX_BODY_BYTES) }), deps)).status).toBe(413);
    expect(sent).toHaveLength(0);
  });

  it('429 for a second message within a minute', async () => {
    const { deps } = setup();
    expect((await handleMessage(req(good), deps)).status).toBe(200);
    expect((await handleMessage(req(good), deps)).status).toBe(429);
    expect((await handleMessage(req(good), { ...deps, now: NOW + 61_000 })).status).toBe(200);
  });

  it('503 without a key; 502 when delivery fails, and the visitor can retry at once', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect((await handleMessage(req(good), setup({ env: {} }).deps)).status).toBe(503);
    let fail = true;
    const { deps } = setup({ fetchFn: async () => (fail ? new Response('nope', { status: 500 }) : new Response('{}')) });
    expect((await handleMessage(req(good), deps)).status).toBe(502);
    fail = false;
    expect((await handleMessage(req(good), deps)).status).toBe(200);
    // never logs the message itself
    expect(JSON.stringify(err.mock.calls)).not.toContain('loved the case files');
  });

  it('a name with line breaks can’t inject into the subject', () => {
    const { subject } = composeEmail({ name: 'Ana\nBcc: x@evil.example', email: '', message: 'hello there' });
    expect(subject).not.toMatch(/[\r\n]/);
  });
});

describe('security headers into .vercel/output/config.json', () => {
  it('turns vercel.json sources into anchored regexes', () => {
    expect(sourceToSrc('/(.*)')).toBe('^/(.*)$');
    expect(sourceToSrc('/_astro/(.*)')).toBe('^/_astro/(.*)$');
    expect(sourceToSrc('/news.json')).toBe('^/news\\.json$');
    expect(() => sourceToSrc('/:slug')).toThrow();
    expect(() => sourceToSrc('no-slash')).toThrow();
  });

  it('puts the header routes first, before the adapter’s routes, applying to everything', () => {
    const routes = withHeaderRoutes([{ handle: 'filesystem' }, { src: '^/api/message$', dest: '_render' }], [
      { source: '/(.*)', headers: [{ key: 'Content-Security-Policy', value: "default-src 'self'" }] },
    ]);
    expect(routes[0]).toEqual({ src: '^/(.*)$', headers: { 'Content-Security-Policy': "default-src 'self'" }, continue: true });
    expect(routes).toHaveLength(3);
    expect(new RegExp(routes[0]!.src!).test('/api/message')).toBe(true);
  });
});
