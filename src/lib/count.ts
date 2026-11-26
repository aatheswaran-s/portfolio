/**
 * Count-up figures (achievements, TryHackMe stats). Rankings count *down* to where they landed
 * ("Top 100%" → "Top 1%", "100th" → "7th"); plain numbers count up, keeping decimals and thousands commas.
 * Anything that isn't a number ("IEEE", "Diamond") is left alone.
 */

export interface CountSpec {
  from: number;
  to: number;
  format(n: number): string;
}

export function ordinal(n: number): string {
  const v = Math.abs(n) % 100;
  const s = v >= 11 && v <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[v % 10] ?? 'th';
  return `${n}${s}`;
}

export function countSpec(text: string): CountSpec | null {
  const t = text.trim();
  let m = /^Top (\d+)%$/.exec(t);
  if (m) {
    const to = Number(m[1]);
    return to < 100 ? { from: 100, to, format: (n) => `Top ${Math.round(n)}%` } : null;
  }
  m = /^(\d+)(st|nd|rd|th)$/.exec(t);
  if (m) {
    const to = Number(m[1]);
    return to < 100 ? { from: 100, to, format: (n) => ordinal(Math.round(n)) } : null;
  }
  if (/^\d{1,3}(,\d{3})+$/.test(t)) {
    const to = Number(t.replace(/,/g, ''));
    return { from: 0, to, format: (n) => Math.round(n).toLocaleString('en-US') };
  }
  m = /^(\d+)\.(\d+)$/.exec(t);
  if (m) {
    const decimals = m[2]!.length;
    return { from: 0, to: Number(t), format: (n) => n.toFixed(decimals) };
  }
  if (/^\d+$/.test(t)) return { from: 0, to: Number(t), format: (n) => String(Math.round(n)) };
  return null;
}

/** Ease-out cubic: fast start, gentle landing. */
export const easeOut = (p: number): number => 1 - (1 - Math.min(1, Math.max(0, p))) ** 3;
