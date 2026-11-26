import { nav, settle, type NavLike } from './util';

export type OSKind = 'win11' | 'win10' | 'windows' | 'macos' | 'ios' | 'ipados' | 'android' | 'linux' | 'chromeos';

export interface OSResult {
  kind: OSKind;
  label: string;
  /** Windows where the browser won't say which version (Firefox, Safari, or the hint failed). */
  versionHidden?: boolean;
}

const LABELS: Record<OSKind, string> = {
  win11: 'Windows 11',
  win10: 'Windows 10',
  windows: 'Windows',
  macos: 'macOS',
  ios: 'iOS',
  ipados: 'iPadOS',
  android: 'Android',
  linux: 'Linux',
  chromeos: 'ChromeOS',
};

const make = (kind: OSKind, versionHidden?: boolean): OSResult =>
  versionHidden ? { kind, label: LABELS[kind], versionHidden } : { kind, label: LABELS[kind] };

/** Sync answer from the user-agent string. Windows comes back as plain `windows`. */
export function osFromUA(ua: string, maxTouchPoints = 0): OSResult | null {
  if (!ua) return null;
  if (/iPhone|iPod/.test(ua)) return make('ios');
  if (/iPad/.test(ua)) return make('ipados');
  // iPadOS 13+ asks for the desktop site and says "Macintosh". Real Macs have no touch points.
  if (/Macintosh|Mac OS X/.test(ua)) return make(maxTouchPoints > 1 ? 'ipados' : 'macos');
  if (/Android/.test(ua)) return make('android');
  if (/CrOS/.test(ua)) return make('chromeos');
  if (/Windows/.test(ua)) return make('windows');
  if (/Linux/.test(ua)) return make('linux');
  return null;
}

/**
 * Windows `platformVersion` from UA client hints: major ≥ 13 is Windows 11, 1–10 is Windows 10.
 * 0 is Windows 8.1 or older; we don't name that, so it's `null`.
 */
export function windowsFromPlatformVersion(v: unknown): 'win11' | 'win10' | null {
  if (typeof v !== 'string') return null;
  const major = Number.parseInt(v.split('.')[0] ?? '', 10);
  if (!Number.isFinite(major)) return null;
  if (major >= 13) return 'win11';
  if (major >= 1) return 'win10';
  return null;
}

export async function detectOS(n: NavLike = nav()): Promise<OSResult | null> {
  const base = osFromUA(n.userAgent ?? '', n.maxTouchPoints ?? 0);
  if (!base || base.kind !== 'windows') return base;

  const ghev = n.userAgentData?.getHighEntropyValues;
  if (typeof ghev !== 'function') return make('windows', true); // Firefox / Safari: can't tell 10 from 11

  const hints = await settle(() => ghev.call(n.userAgentData, ['platformVersion']), 800);
  if (!hints) return make('windows', true);
  const version = hints['platformVersion'];
  const win = windowsFromPlatformVersion(version);
  if (win) return make(win);
  // The browser answered, and it's older than 10: say "Windows", but don't claim it's hiding anything.
  return typeof version === 'string' ? make('windows') : make('windows', true);
}
