/** Phase 7: spot the phish, facts, theme, scythe pointing, skill explanations. */
import { describe, expect, it } from 'vitest';
import { FAKE, REAL, makeRound, verdictLine } from '../src/lib/phish';
import { FACTS, factDeck, nextFact, readSeen, markSeen, FACTS_KEY } from '../src/lib/vesper/facts';
import { themeFrom } from '../src/lib/theme';
import { reapAngle, armAngle, isAiming } from '../src/components/keeper/keeper';
import { skillDomains, WHAT } from '../src/data/skills';
import { logoPale } from '../src/data/brands';
import { SECTIONS } from '../src/lib/vesper/lines';
import { hobbies } from '../src/data/site';

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

describe('spot the phish', () => {
  it('every round has three distinct links, exactly one of them fake', () => {
    const reals = new Set(REAL.map((r) => r.url));
    const fakes = new Set(FAKE.map((f) => f.url));
    for (let s = 1; s < 400; s++) {
      const r = makeRound(seeded(s));
      expect(new Set(r.links).size).toBe(3);
      expect(r.links.filter((l) => fakes.has(l))).toHaveLength(1);
      expect(r.links.filter((l) => reals.has(l))).toHaveLength(2);
      expect(r.links[r.fake]).toBe(r.phish.url);
      // the real links are for other services than the fake one imitates
      const services = r.links.filter((l) => reals.has(l)).map((l) => REAL.find((x) => x.url === l)!.service);
      expect(services).not.toContain(r.phish.service);
    }
  });

  it('mixes all three tricks, and every fake explains itself', () => {
    expect(new Set(FAKE.map((f) => f.trick))).toEqual(new Set(['lookalike', 'subdomain', 'tld']));
    for (const f of FAKE) {
      expect(f.why.length).toBeGreaterThan(10);
      expect(REAL.some((r) => r.url === f.url)).toBe(false);
    }
    expect(new Set(FAKE.map((f) => f.id)).size).toBe(FAKE.length);
  });

  it('never repeats the last fake', () => {
    for (let s = 1; s < 200; s++) {
      const first = makeRound(seeded(s));
      expect(makeRound(seeded(s), first.phish.id).phish.id).not.toBe(first.phish.id);
    }
  });

  it('verdicts: caught, took the bait, no answer', () => {
    const r = makeRound(seeded(7));
    expect(verdictLine(r, r.fake).caught).toBe(true);
    expect(verdictLine(r, (r.fake + 1) % 3).caught).toBe(false);
    expect(verdictLine(r, null).caught).toBeNull();
  });
});

describe('did you know', () => {
  it('has unique ids, a year, a source and incidents first in the deck', () => {
    expect(new Set(FACTS.map((f) => f.id)).size).toBe(FACTS.length);
    for (const f of FACTS) {
      expect(f.source).toMatch(/^https:\/\//);
      expect(f.year).toBeGreaterThan(1900);
      expect(f.text.length).toBeLessThan(260);
    }
    const deck = factDeck(seeded(3));
    expect(deck).toHaveLength(FACTS.length);
    const firstTech = deck.findIndex((f) => f.kind === 'tech');
    expect(deck.slice(firstTech).every((f) => f.kind === 'tech')).toBe(true);
  });

  it('no repeats in a visit; storage survives junk', () => {
    const seen = new Set(FACTS.slice(0, -1).map((f) => f.id));
    expect(nextFact(seen)?.id).toBe(FACTS.at(-1)!.id);
    expect(nextFact(new Set(FACTS.map((f) => f.id)))).toBeNull();
    const mem = new Map<string, string>();
    const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    markSeen(store, 'xz');
    markSeen(store, 'nope');
    expect([...readSeen(store)]).toEqual(['xz']);
    mem.set(FACTS_KEY, '{bad');
    expect(readSeen(store).size).toBe(0);
  });
});

describe('theme', () => {
  it('only "light" is light', () => {
    expect(themeFrom('light')).toBe('light');
    for (const v of [null, undefined, '', 'dark', 'LIGHT', '<script>']) expect(themeFrom(v)).toBe('dark');
  });
});

describe('scythe pointing', () => {
  it('keeps the blade away from his face', () => {
    for (const [dx, dy] of [[300, 0], [300, -400], [300, 400], [-300, 0], [0, -500], [0, 500], [-200, -200]] as const) {
      const a = reapAngle(dx, dy);
      expect(a).toBeGreaterThanOrEqual(24);
      expect(a).toBeLessThanOrEqual(150);
    }
    expect(reapAngle(300, 0)).toBe(armAngle(300, 0) + 94);
    expect(isAiming('reap')).toBe(true);
    expect(isAiming('point')).toBe(true);
    expect(isAiming('shield')).toBe(false);
  });
});

describe('skills explained', () => {
  it('all 74 skills have a short what line, and nothing extra is listed', () => {
    const all = skillDomains.flatMap((d) => d.groups.flatMap((g) => g.skills));
    expect(all).toHaveLength(74);
    for (const s of all) {
      expect(s.what, s.name).toBeTruthy();
      expect(s.what.length, s.name).toBeLessThanOrEqual(90);
      expect(s.what).toBe(s.what.trim());
    }
    expect(Object.keys(WHAT).sort()).toEqual(all.map((s) => s.name).sort());
  });

  it('pale logos get darkened in light mode', () => {
    expect(logoPale('javascript')).toBe(true);
    expect(logoPale('react')).toBe(true);
    expect(logoPale('python')).toBe(false);
    expect(logoPale('nope')).toBe(false);
  });
});

describe('off-duty + facts section copy', () => {
  it('football is #4 with the siuuu, cricket is divisions', () => {
    expect(hobbies[0]!.detail).toBe('divisions cricket');
    expect(hobbies[1]!.label).toContain('#4');
    expect(hobbies[1]!.detail).toMatch(/CR7.*siuuu/);
    expect(JSON.stringify(SECTIONS)).not.toMatch(/division cricket/);
    expect(SECTIONS.facts.el).toBe('#did-you-know');
  });
});

import { parseFeed, frontPage, ago, validNews, safeLink, cleanText } from '../src/lib/news';

describe("vesper's newspaper", () => {
  const rss = `<?xml version="1.0"?><rss><channel><title>Feed</title>
    <item><title><![CDATA[Big <b>breach</b> &amp; more]]></title><link>https://example.com/a</link><pubDate>Fri, 27 Nov 2026 08:00:00 GMT</pubDate></item>
    <item><title>Evil</title><link>javascript:alert(1)</link></item>
    <item><title>Old one &#8217;s here</title><link>https://example.com/b</link><pubDate>Mon, 02 Nov 2026 08:00:00 GMT</pubDate></item>
  </channel></rss>`;
  const atom = `<feed><entry><title>Atom &lt;story&gt;</title><link rel="alternate" href="https://example.org/x"/><updated>2026-11-26T10:00:00Z</updated></entry></feed>`;

  it('parses RSS and Atom, strips tags, drops non-https links', () => {
    const items = parseFeed(rss, 'A');
    expect(items.map((i) => i.title)).toEqual(['Big breach & more', 'Old one ’s here']);
    expect(items[0]!.date).toBe('2026-11-27T08:00:00.000Z');
    const a = parseFeed(atom, 'B');
    // encoded tags are dropped too (belt and braces; text goes in with textContent anyway)
    expect(a[0]).toMatchObject({ title: 'Atom', link: 'https://example.org/x' });
    expect(parseFeed('<html>nope</html>', 'C')).toEqual([]);
    expect(safeLink('http://plain.example')).toBeNull();
    expect(cleanText('<script>x</script>&lt;img onerror=1&gt;')).not.toMatch(/[<>]/);
  });

  it('front page: fresh first, round-robin across sources, no duplicates', () => {
    const now = Date.parse('2026-11-27T12:00:00Z');
    const items = [...parseFeed(rss, 'A'), ...parseFeed(atom, 'B'), ...parseFeed(rss, 'A')];
    const fp = frontPage(items, now, 8);
    expect(fp.map((i) => i.source)).toEqual(['A', 'B', 'A']);
    expect(new Set(fp.map((i) => i.title)).size).toBe(fp.length);
    expect(ago('2026-11-27T08:00:00Z', now)).toBe('today');
    expect(ago('', now)).toBe('recently');
  });

  it('a tampered news.json yields nothing unsafe', () => {
    expect(validNews(null)).toEqual([]);
    expect(validNews({ items: [{ title: 'x', link: 'javascript:1', source: 's' }, { title: 'ok', link: 'https://a.b/c', source: 's', date: 1 }] })).toEqual([
      { title: 'ok', link: 'https://a.b/c', source: 's', date: '' },
    ]);
  });
});

import { phoneFromModel, detectPhone } from '../src/lib/probes/phone';
import { phoneFact, machineFact } from '../src/lib/roasts';
import { CRED_WHAT, THM_WHY } from '../src/data/explain';
import { credentials } from '../src/data/credentials';
import { featuredOrder } from '../src/data/tryhackme';

describe('phone model (Android only, never a guess)', () => {
  it('names Samsung codes it knows, whatever the region suffix', () => {
    expect(phoneFromModel('SM-S918B')).toEqual({ code: 'SM-S918B', name: 'Galaxy S23 Ultra', year: 2023 });
    expect(phoneFromModel('SM-N970F')?.name).toBe('Galaxy Note10');
    expect(phoneFromModel('sm-a546e')?.name).toBe('Galaxy A54 5G');
  });

  it('skips unknown codes and junk', () => {
    for (const m of ['SM-X999B', 'CPH2449', 'K', '', '23021RAA2Y', 'V2027', '<script>', null, 42, 'x'.repeat(60)]) expect(phoneFromModel(m)).toBeNull();
  });

  it('shows plain names the phone reports itself', () => {
    expect(phoneFromModel('Pixel 8 Pro')).toEqual({ code: 'Pixel 8 Pro', name: 'Pixel 8 Pro', year: 2023 });
    expect(phoneFromModel('Pixel 7a')?.year).toBe(2023);
    expect(phoneFromModel('OnePlus 12')?.name).toBe('OnePlus 12');
    expect(phoneFromModel('Redmi Note 13 Pro')?.year).toBeNull();
  });

  it('asks only Chromium on Android; iPhones and desktops get nothing', async () => {
    const hints = (model: string) => ({ getHighEntropyValues: async () => ({ model }) });
    expect(await detectPhone({ userAgent: 'Mozilla/5.0 (Linux; Android 14; K) Chrome/131', userAgentData: hints('SM-S921B') })).toMatchObject({ name: 'Galaxy S24' });
    expect(await detectPhone({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X)', userAgentData: hints('SM-S921B') })).toBeNull();
    expect(await detectPhone({ userAgent: 'Mozilla/5.0 (Linux; Android 14; K) Firefox/133' })).toBeNull();
  });

  it('roasts: old phone respect, expensive phone, otherwise the reminder; shows in neofetch', () => {
    expect(phoneFact(phoneFromModel('SM-N975F'), 2026)?.roast).toContain('still rocking it');
    expect(phoneFact(phoneFromModel('SM-S928B'), 2026)?.roast).toContain('funeral');
    expect(phoneFact(phoneFromModel('SM-S931B'), 2026)?.roast).toContain('every site');
    expect(phoneFact(null)).toBeNull();
    const m = machineFact({ os: null, phone: phoneFromModel('SM-S918B'), gpu: null, battery: null, threads: null, memory: null, browser: null, time: null }, 'x');
    expect(m?.fact.out.join('\n')).toContain('Device:   Galaxy S23 Ultra');
    expect(m?.fact.rows).toContainEqual(['Phone', 'Galaxy S23 Ultra (SM-S918B)']);
  });
});

describe('hover explanations: certifications + TryHackMe', () => {
  it('every Credly credential and every featured badge has a line', () => {
    for (const c of credentials) expect(CRED_WHAT[c.name], c.name).toBeTruthy();
    for (const b of featuredOrder) expect(THM_WHY[b], b).toBeTruthy();
    expect(Object.keys(CRED_WHAT).sort()).toEqual(credentials.map((c) => c.name).sort());
  });
});

import { onSite } from '../src/lib/news';

describe('security: a hijacked news feed', () => {
  it('drops headlines that link off the feed’s own site', () => {
    const xml = `<rss><item><title>Real</title><link>https://www.bleepingcomputer.com/news/a</link></item>
      <item><title>Hijacked</title><link>https://bleepingcomputer.com.evil.io/login</link></item>
      <item><title>Lookalike</title><link>https://bleepingcomputer-news.com/x</link></item></rss>`;
    expect(parseFeed(xml, 'BC', 'bleepingcomputer.com').map((i) => i.title)).toEqual(['Real']);
    expect(onSite('https://evilbleepingcomputer.com/', 'bleepingcomputer.com')).toBe(false);
    expect(onSite('not a url', 'x.com')).toBe(false);
  });
});

import { ask, UNKNOWNS } from '../src/lib/vesper/answers';
import { JokeDeck } from '../src/lib/vesper/jokes';

describe('chat small talk (owner: "a bit static")', () => {
  const c = (o: Record<string, unknown> = {}) => ({ name: 'Sam', deck: new JokeDeck(), ...o });
  it('knows where he is, and why, in both themes', () => {
    expect(ask('where are you', c({ light: true })).beats[0]!.text).toMatch(/tomb/);
    expect(ask('where are you', c()).beats[0]!.text).toMatch(/bottom-right/);
    expect(ask('why hide?', c({ light: true })).beats[0]!.text).toMatch(/moon/);
    expect(ask('why are you hiding', c()).topic).toBe('why-hide');
  });
  it('small talk, without stealing real topics', () => {
    expect(ask('hi', c()).beats[0]!.text).toBe('hello, Sam.');
    expect(ask('hi, show me projects', c()).topic).not.toBe('hello');
    expect(ask('hire me', c()).topic).toBe('hire');
    expect(ask('how are you', c()).known).toBe(true);
    expect(ask('are you ai', c()).topic).toBe('real');
  });
  it('rotates the fallback instead of repeating it', () => {
    const lines = [0, 1, 2, 3].map((m) => ask('zxqv', c({ misses: m })).beats[0]!.text);
    expect(new Set(lines).size).toBe(UNKNOWNS.length);
  });
});

import { checkMessage, LIMITS } from '../src/lib/message';
import { courses } from '../src/data/credentials';
import { adventOfCyber } from '../src/data/tryhackme';
import { COURSE_WHAT } from '../src/data/explain';

describe('leave a message', () => {
  it('anonymous is fine; message required; email checked only when given', () => {
    expect(checkMessage({ name: '', email: '', message: 'love the radar' })).toEqual({ ok: true, data: { name: '', email: '', message: 'love the radar' } });
    expect(checkMessage({ message: 'hi' }).ok).toBe(false);
    expect(checkMessage({ email: 'not-an-email', message: 'hello there' }).ok).toBe(false);
    expect(checkMessage({ email: 'sam@example.com', message: 'hello there' }).ok).toBe(true);
  });
  it('caps lengths, strips control characters, and quietly drops bots', () => {
    const r = checkMessage({ name: 'x'.repeat(500), message: 'a\u0000b\u0007c'.padEnd(5000, 'z') });
    expect(r.ok && r.data.name.length).toBe(LIMITS.name);
    expect(r.ok && r.data.message.length).toBe(LIMITS.message);
    expect(r.ok && /[\u0000\u0007]/.test(r.data.message)).toBe(false);
    expect(checkMessage({ message: 'buy now', website: 'spam.example' })).toMatchObject({ ok: false, bot: true });
  });
});

describe('certificates added in Phase 7', () => {
  it('courses verify on the issuer site, have an image and a line', () => {
    for (const c of courses) {
      expect(c.verify).toMatch(/^https:\/\/(coursera\.org|ude\.my)\//);
      expect(c.image).toMatch(/\.jpg$/);
      expect(COURSE_WHAT[c.name], c.name).toBeTruthy();
    }
  });
  it('advent of cyber: three years, each with its certificate id', () => {
    expect(adventOfCyber.map((a) => a.year)).toEqual([2023, 2024, 2025]);
    for (const a of adventOfCyber) expect(a.id).toMatch(/^THM-[A-Z0-9]{10}$/);
  });
});

import { decode } from '../src/lib/scramble';

describe('title decode (bug: forEach index became speed 0, title stayed scrambled)', () => {
  it('always ends on the real text, even with a junk speed', async () => {
    const g = globalThis as Record<string, unknown>;
    g.matchMedia ??= () => ({ matches: false });
    g.requestAnimationFrame ??= (cb: () => void) => setTimeout(cb, 0);
    g.addEventListener ??= () => {};
    g.document ??= { documentElement: { dataset: {} } };
    for (const speed of [0, -1, Number.NaN, 1.6]) {
      const attrs: Record<string, string> = {};
      const el = { dataset: {} as Record<string, string>, textContent: 'Vantage', setAttribute: (k: string, v: string) => (attrs[k] = v), removeAttribute: (k: string) => delete attrs[k] };
      decode(el as unknown as HTMLElement, speed);
      await new Promise((r) => setTimeout(r, 400));
      expect(el.textContent, String(speed)).toBe('Vantage');
      expect(el.dataset.decoding).toBeUndefined();
    }
  });
});
