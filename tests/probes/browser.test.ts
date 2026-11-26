import { describe, expect, it } from 'vitest';
import { classifyBrowser, detectBrowser, isWebKitOnly } from '../../src/lib/probes/browser';

const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const EDGE = `${CHROME} Edg/131.0.0.0`;
const OPERA = `${CHROME} OPR/115.0.0.0`;
const FIREFOX = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0';
const SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
const IOS_CHROME = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1';
const IOS_FIREFOX = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/133.0 Mobile/15E148 Safari/605.1.15';
const SAMSUNG = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36';
const ANDROID_CHROME = 'Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

describe('classifyBrowser', () => {
  it('only claims Chrome when the browser brands itself Google Chrome', () => {
    expect(classifyBrowser(CHROME, ['Google Chrome', 'Chromium'])?.kind).toBe('chrome');
    // Vivaldi, Arc, etc. send the same UA but no "Google Chrome" brand.
    expect(classifyBrowser(CHROME, ['Chromium', 'Not_A Brand'])).toBeNull();
    expect(classifyBrowser(CHROME, [])).toBeNull();
  });

  it('detects Edge, Opera, Firefox, Safari, Samsung', () => {
    expect(classifyBrowser(EDGE, ['Microsoft Edge'])?.id).toBe('edge');
    expect(classifyBrowser(OPERA)?.id).toBe('opera');
    expect(classifyBrowser(FIREFOX)?.label).toBe('Firefox');
    expect(classifyBrowser(SAFARI)?.label).toBe('Safari');
    expect(classifyBrowser(SAMSUNG)?.id).toBe('samsung-internet');
  });

  it('names iOS browsers by their own tokens, not as Safari', () => {
    expect(classifyBrowser(IOS_CHROME)?.kind).toBe('chrome');
    expect(classifyBrowser(IOS_FIREFOX)?.kind).toBe('firefox');
  });

  it('Brave wins over the Chrome brand', () => {
    expect(classifyBrowser(CHROME, ['Google Chrome'], true)?.kind).toBe('brave');
    expect(classifyBrowser(CHROME, ['Brave', 'Chromium'])?.kind).toBe('brave');
  });

  it('does not call Android Chrome without brands "Safari"', () => {
    expect(classifyBrowser(ANDROID_CHROME, [])).toBeNull();
  });
});

describe('isWebKitOnly', () => {
  it('is true for desktop Safari and every iOS browser', () => {
    expect(isWebKitOnly(SAFARI)).toBe(true);
    expect(isWebKitOnly(IOS_CHROME)).toBe(true);
    expect(isWebKitOnly(SAFARI, 5)).toBe(true); // iPad in desktop mode
  });

  it('is false for Chromium and Firefox', () => {
    expect(isWebKitOnly(CHROME)).toBe(false);
    expect(isWebKitOnly(FIREFOX)).toBe(false);
    expect(isWebKitOnly(ANDROID_CHROME)).toBe(false);
  });
});

describe('detectBrowser', () => {
  it('asks navigator.brave and tolerates it failing', async () => {
    const brave = { userAgent: CHROME, brave: { isBrave: async () => true } };
    expect((await detectBrowser(brave))?.kind).toBe('brave');
    const broken = { userAgent: CHROME, userAgentData: { brands: [{ brand: 'Google Chrome', version: '131' }] }, brave: { isBrave: () => Promise.reject(new Error('x')) } };
    expect((await detectBrowser(broken))?.kind).toBe('chrome');
  });

  it('returns null with nothing to go on', async () => {
    expect(await detectBrowser({})).toBeNull();
  });
});
