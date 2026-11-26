import { describe, expect, it } from 'vitest';
import { detectMemory, detectThreads, formatMemory } from '../../src/lib/probes/hardware';

const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1';

describe('detectThreads', () => {
  it('reads hardwareConcurrency on Chromium/Firefox', () => {
    expect(detectThreads({ userAgent: CHROME, hardwareConcurrency: 16 })).toBe(16);
  });

  it('skips Safari and iOS, which cap the value', () => {
    expect(detectThreads({ userAgent: SAFARI, hardwareConcurrency: 8 })).toBeNull();
    expect(detectThreads({ userAgent: IPHONE, hardwareConcurrency: 4 })).toBeNull();
  });

  it('rejects missing or junk values', () => {
    expect(detectThreads({ userAgent: CHROME })).toBeNull();
    expect(detectThreads({ userAgent: CHROME, hardwareConcurrency: 0 })).toBeNull();
    expect(detectThreads({ userAgent: CHROME, hardwareConcurrency: 2.5 })).toBeNull();
  });
});

describe('detectMemory', () => {
  it('reads deviceMemory', () => {
    expect(detectMemory({ deviceMemory: 8 })).toBe(8);
    expect(detectMemory({ deviceMemory: 0.5 })).toBe(0.5);
  });

  it('returns null where unsupported', () => {
    expect(detectMemory({})).toBeNull();
    expect(detectMemory({ deviceMemory: 0 })).toBeNull();
    expect(detectMemory({ deviceMemory: NaN })).toBeNull();
  });

  it('is always phrased as a floor', () => {
    expect(formatMemory(8)).toBe('at least 8 GB');
    expect(formatMemory(0.5)).toBe('at least 512 MB');
  });
});
