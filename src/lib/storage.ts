/**
 * Everything the site keeps about a visitor, all in their own browser (brief §11):
 * intro-seen flag, cleaned first name, visit count, last-visit timestamp, owner flag. Nothing else.
 */
import { firstName } from './firstName';
import type { VisitSnapshot } from './probes/visits';

export const KEYS = {
  seen: 'aat_seen',
  name: 'aat_name',
  visits: 'aat_visits',
  last: 'aat_last',
  owner: 'aat_owner',
} as const;

/** Per-tab marker so a reload doesn't count as a new visit. */
const SESSION_KEY = 'aat_visit';

export interface KV {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function safeStorage(kind: 'local' | 'session'): KV | null {
  try {
    const s = kind === 'local' ? globalThis.localStorage : globalThis.sessionStorage;
    if (!s) return null;
    const probe = '__aat';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

export function createStore(local: KV | null, session: KV | null = null) {
  const get = (s: KV | null, k: string): string | null => {
    try {
      return s ? s.getItem(k) : null;
    } catch {
      return null;
    }
  };
  const set = (s: KV | null, k: string, v: string) => {
    try {
      s?.setItem(k, v);
    } catch {
      /* storage full or blocked: the intro just plays again next time */
    }
  };
  const int = (v: string | null): number | null => {
    const n = v === null ? NaN : Number.parseInt(v, 10);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };

  return {
    seen: () => get(local, KEYS.seen) === '1',
    markSeen: () => set(local, KEYS.seen, '1'),

    /** The stored name, re-cleaned so a hand-edited value can't smuggle anything in. */
    name(): string | null {
      const raw = get(local, KEYS.name);
      if (!raw) return null;
      const clean = firstName(raw.slice(0, 40));
      return clean || null;
    },
    setName(name: string) {
      const clean = firstName(name);
      if (clean) set(local, KEYS.name, clean);
    },

    owner: () => get(local, KEYS.owner) === '1',

    /**
     * Count this visit once per tab session and return what the reveal needs. The owner's own devices
     * (`aat_owner = "1"`) are never counted.
     */
    recordVisit(now: number): VisitSnapshot {
      const cached = get(session, SESSION_KEY);
      if (cached) {
        try {
          const snap = JSON.parse(cached) as VisitSnapshot;
          if (Number.isInteger(snap.count) && snap.count >= 1) return { ...snap, now };
        } catch {
          /* fall through and recount */
        }
      }
      const count = int(get(local, KEYS.visits)) ?? 0;
      const prevAt = int(get(local, KEYS.last));
      let snap: VisitSnapshot;
      if (get(local, KEYS.owner) === '1') {
        snap = { count: Math.max(count, 1), prevAt, now };
      } else {
        snap = { count: count + 1, prevAt, now };
        set(local, KEYS.visits, String(snap.count));
        set(local, KEYS.last, String(now));
      }
      set(session, SESSION_KEY, JSON.stringify(snap));
      return snap;
    },
  };
}

export type Store = ReturnType<typeof createStore>;
