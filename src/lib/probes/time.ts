export const HOME_TZ = 'Asia/Kolkata';

/** Chrome still reports the legacy alias `Asia/Calcutta` for India. Both are home. */
export function isHomeZone(tz: string | null | undefined): boolean {
  return tz === HOME_TZ || tz === 'Asia/Calcutta';
}

export interface LocalTime {
  hour: number;
  minute: number;
  /** 0 = Sunday. */
  weekday: number;
  weekdayName: string;
  /** "11:14 pm" */
  clock: string;
  /** IANA zone, or null if the browser won't say. */
  timeZone: string | null;
  /** What `date` prints: "Thu Nov 26 23:14:05 GMT+5:30 2026". */
  dateLine: string;
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n: number) => String(n).padStart(2, '0');

export function clock(hour: number, minute: number): string {
  const h12 = hour % 12 || 12;
  return `${h12}:${pad(minute)} ${hour < 12 ? 'am' : 'pm'}`;
}

function zoneInfo(d: Date): { tz: string | null; abbr: string } {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || null;
    const parts = new Intl.DateTimeFormat('en-US', { timeZoneName: 'short' }).formatToParts(d);
    const abbr = parts.find((p) => p.type === 'timeZoneName')?.value ?? '';
    return { tz, abbr };
  } catch {
    return { tz: null, abbr: '' };
  }
}

/** Reads the visitor's own clock. Uses local getters, so it's whatever their OS says. */
export function detectTime(d: Date = new Date()): LocalTime | null {
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) return null;
  const { tz, abbr } = zoneInfo(d);
  const hour = d.getHours();
  const minute = d.getMinutes();
  const weekday = d.getDay();
  const dayAbbr = DAYS[weekday]!.slice(0, 3);
  const dd = String(d.getDate()).padStart(2, ' ');
  const time = `${pad(hour)}:${pad(minute)}:${pad(d.getSeconds())}`;
  const dateLine = [dayAbbr, MONTHS[d.getMonth()], dd, time, abbr, d.getFullYear()].filter(Boolean).join(' ');
  return { hour, minute, weekday, weekdayName: DAYS[weekday]!, clock: clock(hour, minute), timeZone: tz, dateLine };
}

export type TimeMood = 'late-night' | 'early' | 'friday-night' | 'weekend' | 'elsewhere' | null;

/** Which roast applies, in DECISIONS §4 order. Normal weekday hours at home → null. */
export function timeMood(t: Pick<LocalTime, 'hour' | 'weekday' | 'timeZone'>): TimeMood {
  if (t.hour < 5) return 'late-night';
  if (t.hour < 8) return 'early';
  if (t.weekday === 5 && t.hour >= 18) return 'friday-night';
  if (t.weekday === 0 || t.weekday === 6) return 'weekend';
  if (t.timeZone && !isHomeZone(t.timeZone)) return 'elsewhere';
  return null;
}
