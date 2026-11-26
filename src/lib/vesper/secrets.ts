/**
 * The secrets tracker (owner, Phase 4 round 4): twelve easter eggs, counted in the visitor's own browser
 * (localStorage `aat_found`, a list of ids from the fixed list below and nothing else). Never sent anywhere.
 */
import type { KV } from '../storage';

export interface Secret {
  id: string;
  /** Shown once found. */
  name: string;
  /** Shown while it's still hidden. */
  hint: string;
}

export const SECRETS: readonly Secret[] = [
  { id: 'v3sper', name: 'summoned v3sper', hint: 'say my name. the way hackers spell it.' },
  { id: 'vim', name: 'escaped vim', hint: 'get in. get out. most never do.' },
  { id: 'rm', name: 'tried rm -rf /', hint: 'try to delete everything.' },
  { id: 'sudo', name: 'not in the sudoers file', hint: 'ask for root.' },
  { id: 'secrets', name: 'read .secrets', hint: 'some files start with a dot.' },
  { id: 'thanos', name: 'summoned thanos', hint: 'a purple name. i expect him.' },
  { id: 'hireme', name: 'hireMe() in the console', hint: 'devtools. the console says hi.' },
  { id: 'konami', name: 'the konami code', hint: '↑ ↑ ↓ ↓ …' },
  { id: 'poke', name: 'poked me five times', hint: 'i bruise easily. try it.' },
  { id: 'jokes', name: 'heard five jokes', hint: 'ask me for jokes. many.' },
  { id: '404', name: 'found a page that isn’t there', hint: 'go somewhere that doesn’t exist.' },
  { id: 'night', name: 'visited between midnight and 5 am', hint: 'come back when you should be asleep.' },
];

export const KEY = 'aat_found';
const IDS = new Set(SECRETS.map((s) => s.id));

/** Only known ids survive a read, so a hand-edited value can't inject anything. */
export function readFound(store: KV | null): string[] {
  try {
    const raw = JSON.parse(store?.getItem(KEY) ?? '[]');
    if (!Array.isArray(raw)) return [];
    return [...new Set(raw.filter((x): x is string => typeof x === 'string' && IDS.has(x)))];
  } catch {
    return [];
  }
}

/** Marks a secret found. Returns the new count, or null if it was already found (or unknown). */
export function markFound(store: KV | null, id: string): number | null {
  if (!IDS.has(id)) return null;
  const found = readFound(store);
  if (found.includes(id)) return null;
  found.push(id);
  try {
    store?.setItem(KEY, JSON.stringify(found));
  } catch {
    /* blocked storage: it still counts for this page */
  }
  return found.length;
}

export function secretName(id: string): string {
  return SECRETS.find((s) => s.id === id)?.name ?? id;
}

export const ALL_FOUND_LINE = "all twelve. you're either a hacker or very bored. either way: hire him.";
