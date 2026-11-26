/**
 * Homepage greeting (DECISIONS §9): returning visitors are remembered with when they were last here.
 * The timestamp only ever lives in their own browser.
 */
import { clock } from './probes/time';
import type { VisitSnapshot } from './probes/visits';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const startOfDay = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** "earlier today, 3:10 pm" · "yesterday, 11:40 pm" · "Tuesday, 11:40 pm" · "20 Nov, 9:05 am". */
export function lastSeenLabel(prevAt: number, now: number): string | null {
  if (!Number.isFinite(prevAt) || prevAt > now) return null;
  const d = new Date(prevAt);
  const time = clock(d.getHours(), d.getMinutes());
  const days = Math.round((startOfDay(now) - startOfDay(prevAt)) / 86_400_000);
  if (days === 0) return `earlier today, ${time}`;
  if (days === 1) return `yesterday, ${time}`;
  if (days < 7) return `${DAYS[d.getDay()]}, ${time}`;
  return `${d.getDate()} ${MONTHS[d.getMonth()]}, ${time}`;
}

/** Text for `[data-greeting-name]` on a returning visit (intro already seen). */
export function returningGreeting(name: string | null, visit: VisitSnapshot | null): string {
  const hello = name ? `welcome back, ${name}.` : 'welcome back.';
  const seen = visit && visit.count > 1 && visit.prevAt !== null ? lastSeenLabel(visit.prevAt, visit.now) : null;
  return seen ? `${hello} last here ${seen}.` : hello;
}
