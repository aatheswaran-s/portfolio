export interface VisitSnapshot {
  /** Including this visit. */
  count: number;
  /** ms timestamp of the previous visit, if any. */
  prevAt: number | null;
  now: number;
}

export type VisitKind =
  | { kind: 'first' }
  | { kind: 'regular' }
  | { kind: 'same-day' }
  | { kind: 'days-later'; days: number }
  | { kind: 'again' };

const sameLocalDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();

export function classifyVisit(v: VisitSnapshot | null | undefined): VisitKind | null {
  if (!v || !Number.isInteger(v.count) || v.count < 1) return null;
  if (v.count === 1) return { kind: 'first' };
  if (v.count >= 5) return { kind: 'regular' };
  if (v.prevAt !== null && v.prevAt <= v.now) {
    if (sameLocalDay(v.prevAt, v.now)) return { kind: 'same-day' };
    const days = Math.floor((v.now - v.prevAt) / 86_400_000);
    if (days >= 1) return { kind: 'days-later', days };
  }
  return { kind: 'again' };
}
