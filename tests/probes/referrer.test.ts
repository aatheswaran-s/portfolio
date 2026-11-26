import { describe, expect, it } from 'vitest';
import { classifyReferrer } from '../../src/lib/probes/referrer';

describe('classifyReferrer', () => {
  it.each([
    ['https://www.linkedin.com/', 'linkedin', 'linkedin.com'],
    ['https://lnkd.in/abc', 'linkedin', 'lnkd.in'],
    ['https://www.google.com/', 'google', 'google.com'],
    ['https://www.google.co.in/', 'google', 'google.co.in'],
    ['https://github.com/aatheswaran-s', 'github', 'github.com'],
    ['https://t.co/xyz', 'x', 't.co'],
    ['https://x.com/', 'x', 'x.com'],
    ['https://news.ycombinator.com/', 'other', 'news.ycombinator.com'],
  ])('%s → %s', (ref, source, host) => {
    expect(classifyReferrer(ref, 'aatheswaran.dev')).toMatchObject({ source, host });
  });

  it('does not mistake lookalike domains', () => {
    expect(classifyReferrer('https://notlinkedin.com/')?.source).toBe('other');
    expect(classifyReferrer('https://google.evil.com/')?.source).toBe('other');
  });

  it('skips empty, same-site and non-http referrers', () => {
    expect(classifyReferrer('')).toBeNull();
    expect(classifyReferrer(undefined)).toBeNull();
    expect(classifyReferrer('https://www.aatheswaran.dev/cases/argus', 'aatheswaran.dev')).toBeNull();
    expect(classifyReferrer('android-app://com.linkedin.android/')).toBeNull();
    expect(classifyReferrer('not a url')).toBeNull();
  });

  it('keeps the printed URL short and query-free', () => {
    const r = classifyReferrer(`https://example.com/${'a'.repeat(200)}?token=secret`);
    expect(r!.url.length).toBeLessThanOrEqual(80);
    expect(r!.url).not.toContain('secret');
  });
});
