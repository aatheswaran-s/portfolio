import { describe, expect, it } from 'vitest';
import { detectGPC, detectWebdriver } from '../../src/lib/probes/privacy';
import { classifyVisit } from '../../src/lib/probes/visits';
import { looksLikeInjection } from '../../src/lib/probes/injection';

describe('detectGPC / detectWebdriver', () => {
  it('only an explicit true counts', () => {
    expect(detectGPC({ globalPrivacyControl: true })).toBe(true);
    expect(detectGPC({ globalPrivacyControl: false })).toBe(false);
    expect(detectGPC({})).toBe(false);
    expect(detectWebdriver({ webdriver: true })).toBe(true);
    expect(detectWebdriver({ webdriver: false })).toBe(false);
    expect(detectWebdriver({})).toBe(false);
  });

  it('survives a throwing getter', () => {
    const evil = Object.defineProperty({}, 'webdriver', { get: () => { throw new Error('x'); } });
    expect(detectWebdriver(evil)).toBe(false);
  });
});

describe('classifyVisit', () => {
  const day = 86_400_000;
  const now = new Date(2026, 10, 26, 15, 0).getTime();

  it('first visit', () => {
    expect(classifyVisit({ count: 1, prevAt: null, now })).toEqual({ kind: 'first' });
  });

  it('5+ is a regular, whatever the timing', () => {
    expect(classifyVisit({ count: 7, prevAt: now - 1000, now })).toEqual({ kind: 'regular' });
  });

  it('same calendar day', () => {
    expect(classifyVisit({ count: 2, prevAt: now - 3_600_000, now })).toEqual({ kind: 'same-day' });
  });

  it('days later', () => {
    expect(classifyVisit({ count: 3, prevAt: now - 4 * day - 1000, now })).toEqual({ kind: 'days-later', days: 4 });
  });

  it('yesterday but under 24h is just "back again"', () => {
    const lateLastNight = new Date(2026, 10, 25, 23, 0).getTime();
    expect(classifyVisit({ count: 2, prevAt: lateLastNight, now })).toEqual({ kind: 'again' });
  });

  it('a clock that went backwards or missing timestamp → "again"', () => {
    expect(classifyVisit({ count: 2, prevAt: now + day, now })).toEqual({ kind: 'again' });
    expect(classifyVisit({ count: 2, prevAt: null, now })).toEqual({ kind: 'again' });
  });

  it('junk → null', () => {
    expect(classifyVisit(null)).toBeNull();
    expect(classifyVisit({ count: 0, prevAt: null, now })).toBeNull();
  });
});

describe('looksLikeInjection', () => {
  it.each(['<script>alert(1)</script>', "' or 1=1", '" OR ""="', 'bob; --', '${7*7}', '../../etc/passwd', '<img src=x>'])(
    'flags %s',
    (s) => expect(looksLikeInjection(s)).toBe(true),
  );

  it.each(['Priya', "O'Brien", 'Anne-Marie', 'S. Aatheswaran', 'José', 'a < b'])('lets %s through', (s) =>
    expect(looksLikeInjection(s)).toBe(false),
  );
});
