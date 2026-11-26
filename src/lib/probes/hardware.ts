import { nav, type NavLike } from './util';
import { isWebKitOnly } from './browser';

/** Logical CPU threads. Skipped on WebKit-only engines, which cap the value. */
export function detectThreads(n: NavLike = nav()): number | null {
  const v = n.hardwareConcurrency;
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 1) return null;
  if (isWebKitOnly(n.userAgent ?? '', n.maxTouchPoints ?? 0)) return null;
  return v;
}

/** `navigator.deviceMemory` in GB. Chromium rounds down and caps it, so it's always a floor. */
export function detectMemory(n: NavLike = nav()): number | null {
  const v = n.deviceMemory;
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) return null;
  return v;
}

/** 8 → "at least 8 GB", 0.5 → "at least 512 MB". */
export function formatMemory(gb: number): string {
  return gb >= 1 ? `at least ${gb} GB` : `at least ${Math.round(gb * 1024)} MB`;
}
