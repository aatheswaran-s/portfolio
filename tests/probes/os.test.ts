import { describe, expect, it } from 'vitest';
import { detectOS, osFromUA, windowsFromPlatformVersion } from '../../src/lib/probes/os';

const UA = {
  winChrome: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  winFirefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  ipadOld: 'Mozilla/5.0 (iPad; CPU OS 12_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/12.1 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  linux: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  cros: 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
};

describe('osFromUA', () => {
  it('reads each platform', () => {
    expect(osFromUA(UA.winChrome)?.kind).toBe('windows');
    expect(osFromUA(UA.mac, 0)?.label).toBe('macOS');
    expect(osFromUA(UA.iphone)?.label).toBe('iOS');
    expect(osFromUA(UA.ipadOld)?.label).toBe('iPadOS');
    expect(osFromUA(UA.android)?.label).toBe('Android');
    expect(osFromUA(UA.linux)?.label).toBe('Linux');
    expect(osFromUA(UA.cros)?.label).toBe('ChromeOS');
  });

  it('applies the iPad fix: a "Macintosh" with touch points is an iPad', () => {
    expect(osFromUA(UA.mac, 5)?.kind).toBe('ipados');
    expect(osFromUA(UA.mac, 1)?.kind).toBe('macos');
  });

  it('does not call Android "Linux"', () => {
    expect(osFromUA(UA.android)?.kind).toBe('android');
  });

  it('returns null for empty or unknown agents', () => {
    expect(osFromUA('')).toBeNull();
    expect(osFromUA('curl/8.0')).toBeNull();
  });
});

describe('windowsFromPlatformVersion', () => {
  it('maps major ≥ 13 to Windows 11 and 1–10 to Windows 10', () => {
    expect(windowsFromPlatformVersion('15.0.0')).toBe('win11');
    expect(windowsFromPlatformVersion('13.0.0')).toBe('win11');
    expect(windowsFromPlatformVersion('10.0.0')).toBe('win10');
    expect(windowsFromPlatformVersion('1.0.0')).toBe('win10');
  });

  it('refuses to name anything older or malformed', () => {
    expect(windowsFromPlatformVersion('0.3.0')).toBeNull();
    expect(windowsFromPlatformVersion('')).toBeNull();
    expect(windowsFromPlatformVersion(undefined)).toBeNull();
    expect(windowsFromPlatformVersion(13)).toBeNull();
  });
});

describe('detectOS', () => {
  const hints = (v: unknown) => ({
    userAgent: UA.winChrome,
    userAgentData: { getHighEntropyValues: async () => ({ platformVersion: v }) },
  });

  it('upgrades Windows to 11 or 10 with client hints', async () => {
    expect(await detectOS(hints('15.0.0'))).toEqual({ kind: 'win11', label: 'Windows 11' });
    expect(await detectOS(hints('10.0.0'))).toEqual({ kind: 'win10', label: 'Windows 10' });
  });

  it('prints plain "Windows" (version hidden) on Firefox/Safari, never skips', async () => {
    expect(await detectOS({ userAgent: UA.winFirefox })).toEqual({ kind: 'windows', label: 'Windows', versionHidden: true });
  });

  it('treats a rejected or hanging hint as hidden', async () => {
    const rejected = { userAgent: UA.winChrome, userAgentData: { getHighEntropyValues: () => Promise.reject(new Error('no')) } };
    expect((await detectOS(rejected))?.versionHidden).toBe(true);
    const throws = {
      userAgent: UA.winChrome,
      userAgentData: {
        getHighEntropyValues: () => {
          throw new Error('sync');
        },
      },
    };
    expect((await detectOS(throws))?.versionHidden).toBe(true);
  });

  it('says plain Windows without the "won\'t say" flag for pre-10 versions', async () => {
    expect(await detectOS(hints('0.3.0'))).toEqual({ kind: 'windows', label: 'Windows' });
  });

  it('passes non-Windows through untouched', async () => {
    expect((await detectOS({ userAgent: UA.mac, maxTouchPoints: 0 }))?.kind).toBe('macos');
    expect(await detectOS({})).toBeNull();
  });
});
