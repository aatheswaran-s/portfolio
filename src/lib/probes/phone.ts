/**
 * Phone model (brief §5 "getprop ro.product.model", DECISIONS §13 deferred upgrade, built Phase 7 at the owner's
 * request). Chromium on Android reports the model through a high-entropy client hint
 * (`navigator.userAgentData.getHighEntropyValues(['model'])`), e.g. "SM-S918B".
 *
 * Golden rule: shown only when we KNOW what it means:
 *   - a Samsung code in the table below (prefix only; the last letters are the region), or
 *   - a model the phone reports in plain words ("Pixel 8 Pro", "OnePlus 12", "Redmi Note 13 Pro").
 * Anything else (an unknown code) is skipped, never guessed.
 *
 * iPhones: Safari never says which model; only screen size could hint at it, and several models share every
 * size. That would be a guess, so iPhones get no model line at all.
 */
import { nav, settle, type NavLike } from './util';

export interface PhoneResult {
  /** What the browser reported, e.g. "SM-S918B". */
  code: string;
  /** Marketing name, e.g. "Galaxy S23 Ultra". */
  name: string;
  /** Launch year, when known (for the "still rocking it?" line). */
  year: number | null;
}

/** Samsung model-code prefixes → name + launch year. Only codes that are certain. */
const SAMSUNG: Record<string, [string, number]> = {
  'SM-G970': ['Galaxy S10e', 2019],
  'SM-G973': ['Galaxy S10', 2019],
  'SM-G975': ['Galaxy S10+', 2019],
  'SM-N970': ['Galaxy Note10', 2019],
  'SM-N975': ['Galaxy Note10+', 2019],
  'SM-G980': ['Galaxy S20', 2020],
  'SM-G981': ['Galaxy S20', 2020],
  'SM-G985': ['Galaxy S20+', 2020],
  'SM-G986': ['Galaxy S20+', 2020],
  'SM-G988': ['Galaxy S20 Ultra', 2020],
  'SM-G780': ['Galaxy S20 FE', 2020],
  'SM-G781': ['Galaxy S20 FE', 2020],
  'SM-N980': ['Galaxy Note20', 2020],
  'SM-N981': ['Galaxy Note20', 2020],
  'SM-N985': ['Galaxy Note20 Ultra', 2020],
  'SM-N986': ['Galaxy Note20 Ultra', 2020],
  'SM-F916': ['Galaxy Z Fold2', 2020],
  'SM-G991': ['Galaxy S21', 2021],
  'SM-G996': ['Galaxy S21+', 2021],
  'SM-G998': ['Galaxy S21 Ultra', 2021],
  'SM-G990': ['Galaxy S21 FE', 2022],
  'SM-F926': ['Galaxy Z Fold3', 2021],
  'SM-F711': ['Galaxy Z Flip3', 2021],
  'SM-A525': ['Galaxy A52', 2021],
  'SM-A526': ['Galaxy A52 5G', 2021],
  'SM-S901': ['Galaxy S22', 2022],
  'SM-S906': ['Galaxy S22+', 2022],
  'SM-S908': ['Galaxy S22 Ultra', 2022],
  'SM-F936': ['Galaxy Z Fold4', 2022],
  'SM-F721': ['Galaxy Z Flip4', 2022],
  'SM-A536': ['Galaxy A53 5G', 2022],
  'SM-S911': ['Galaxy S23', 2023],
  'SM-S916': ['Galaxy S23+', 2023],
  'SM-S918': ['Galaxy S23 Ultra', 2023],
  'SM-S711': ['Galaxy S23 FE', 2023],
  'SM-F946': ['Galaxy Z Fold5', 2023],
  'SM-F731': ['Galaxy Z Flip5', 2023],
  'SM-A346': ['Galaxy A34 5G', 2023],
  'SM-A546': ['Galaxy A54 5G', 2023],
  'SM-S921': ['Galaxy S24', 2024],
  'SM-S926': ['Galaxy S24+', 2024],
  'SM-S928': ['Galaxy S24 Ultra', 2024],
  'SM-S721': ['Galaxy S24 FE', 2024],
  'SM-F956': ['Galaxy Z Fold6', 2024],
  'SM-F741': ['Galaxy Z Flip6', 2024],
  'SM-A356': ['Galaxy A35 5G', 2024],
  'SM-A556': ['Galaxy A55 5G', 2024],
  'SM-S931': ['Galaxy S25', 2025],
  'SM-S936': ['Galaxy S25+', 2025],
  'SM-S938': ['Galaxy S25 Ultra', 2025],
};

/** Brands that report a plain, readable model name (shown exactly as the phone says it). */
const READABLE = /^(Pixel|OnePlus|Nothing Phone|Redmi|POCO|Xiaomi|moto|motorola|realme|Galaxy)\b[\w +().-]{0,28}$/i;

/** Pure: model string → a result we can stand behind, or null. */
export function phoneFromModel(raw: unknown): PhoneResult | null {
  if (typeof raw !== 'string') return null;
  const code = raw.trim();
  if (!code || code.length > 40) return null;
  const sm = /^(SM-[A-Z]\d{3})[A-Z0-9]{0,3}$/i.exec(code);
  if (sm) {
    const hit = SAMSUNG[sm[1]!.toUpperCase()];
    return hit ? { code, name: hit[0], year: hit[1] } : null;
  }
  const pixel = /^Pixel (\d{1,2})(a)?\b/i.exec(code);
  if (pixel && READABLE.test(code)) {
    const n = Number(pixel[1]);
    // Pixel N launched in 2015 + N (Pixel 4: 2019 … Pixel 9: 2024); the "a" models the spring after
    return { code, name: code, year: n >= 2 ? 2015 + n + (pixel[2] ? 1 : 0) : null };
  }
  if (READABLE.test(code)) return { code, name: code, year: null };
  return null;
}

/** Android + Chromium only; anything missing or slow is null. */
export async function detectPhone(n: NavLike = nav()): Promise<PhoneResult | null> {
  if (!/\bAndroid\b/.test(n.userAgent ?? '')) return null;
  const ghev = n.userAgentData?.getHighEntropyValues;
  if (typeof ghev !== 'function') return null;
  const hints = await settle(() => ghev.call(n.userAgentData, ['model']), 800);
  return phoneFromModel(hints?.['model']);
}
