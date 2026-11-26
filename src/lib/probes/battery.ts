import { nav, settle, type NavLike } from './util';

export interface BatteryInfo {
  /** 0–100, rounded. */
  level: number;
  charging: boolean;
  /** Seconds until full, only while charging and only if the browser knows. */
  fullIn: number | null;
  /** Seconds left, only while discharging and only if the browser knows. */
  left: number | null;
}

interface RawBattery {
  level?: unknown;
  charging?: unknown;
  chargingTime?: unknown;
  dischargingTime?: unknown;
}

const finitePositive = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null;

/**
 * Desktops with no battery report exactly 100% + charging. We can't tell that apart from a laptop sitting
 * on its charger at full, so that case is skipped entirely (DECISIONS §1).
 */
export function normaliseBattery(raw: RawBattery | null | undefined): BatteryInfo | null {
  if (!raw || typeof raw.level !== 'number' || !Number.isFinite(raw.level)) return null;
  if (raw.level < 0 || raw.level > 1) return null;
  const level = Math.round(raw.level * 100);
  const charging = raw.charging === true;
  if (level === 100 && charging) return null;
  return {
    level,
    charging,
    fullIn: charging ? finitePositive(raw.chargingTime) : null,
    left: charging ? null : finitePositive(raw.dischargingTime),
  };
}

/** 2400 → "40m", 7800 → "2h 10m". */
export function formatDuration(seconds: number): string {
  const mins = Math.max(1, Math.round(seconds / 60));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (!h) return `${m}m`;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export async function detectBattery(n: NavLike = nav()): Promise<BatteryInfo | null> {
  const get = n.getBattery;
  if (typeof get !== 'function') return null;
  const raw = await settle(() => get.call(n) as Promise<RawBattery>, 1000);
  return normaliseBattery(raw);
}
