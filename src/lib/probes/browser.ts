import { nav, settle, type NavLike } from './util';
import { osFromUA } from './os';

export type BrowserKind = 'chrome' | 'edge' | 'brave' | 'firefox' | 'safari' | 'opera' | 'samsung';

export interface BrowserResult {
  kind: BrowserKind;
  /** What `echo $BROWSER` prints. */
  id: string;
  /** Dossier value. */
  label: string;
}

const NAMES: Record<BrowserKind, [string, string]> = {
  chrome: ['chrome', 'Chrome'],
  edge: ['edge', 'Edge'],
  brave: ['brave', 'Brave'],
  firefox: ['firefox', 'Firefox'],
  safari: ['safari', 'Safari'],
  opera: ['opera', 'Opera'],
  samsung: ['samsung-internet', 'Samsung Internet'],
};

const make = (kind: BrowserKind): BrowserResult => ({ kind, id: NAMES[kind][0], label: NAMES[kind][1] });

/**
 * Pure classifier. Chrome is only claimed when the browser itself says "Google Chrome" in its client-hint
 * brands (or is Chrome on iOS), because plenty of Chromium forks send a Chrome-identical UA string.
 */
export function classifyBrowser(ua: string, brands: string[] = [], isBrave = false): BrowserResult | null {
  if (isBrave || brands.includes('Brave')) return make('brave');
  if (/\bEdg(e|A|iOS)?\//.test(ua) || brands.includes('Microsoft Edge')) return make('edge');
  if (/\bOPR\/|\bOPT\/|\bOpera\b/.test(ua) || brands.includes('Opera')) return make('opera');
  if (/SamsungBrowser\//.test(ua)) return make('samsung');
  if (/\bFxiOS\/|\bFirefox\//.test(ua)) return make('firefox');
  if (/\bCriOS\//.test(ua) || brands.includes('Google Chrome')) return make('chrome');
  if (/Version\/[\d.]+.*Safari\//.test(ua) && !/Chrome|Chromium|Android/.test(ua)) return make('safari');
  return null;
}

/**
 * WebKit-only engines cap `hardwareConcurrency` (and other values): every iOS/iPadOS browser and desktop Safari.
 */
export function isWebKitOnly(ua: string, maxTouchPoints = 0): boolean {
  const os = osFromUA(ua, maxTouchPoints);
  if (os && (os.kind === 'ios' || os.kind === 'ipados')) return true;
  return /Safari\//.test(ua) && !/Chrome|Chromium|Edg|OPR|Android|Firefox/.test(ua);
}

export async function detectBrowser(n: NavLike = nav()): Promise<BrowserResult | null> {
  const ua = n.userAgent ?? '';
  const brands = (n.userAgentData?.brands ?? []).map((b) => b.brand);
  let brave = false;
  const isBrave = n.brave?.isBrave;
  if (typeof isBrave === 'function') brave = (await settle(() => isBrave.call(n.brave), 500)) === true;
  return classifyBrowser(ua, brands, brave);
}
