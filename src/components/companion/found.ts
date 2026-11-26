/**
 * Finding a secret (src/lib/vesper/secrets.ts): store it, toast it, and tell Vesper (`vesper:secret`) so he
 * can react and the tomb can update its count.
 */
import { toast } from './toast';
import { safeStorage } from '../../lib/storage';
import { ALL_FOUND_LINE, SECRETS, markFound, readFound, secretName } from '../../lib/vesper/secrets';

const seen = new Set<string>(); // this page, in case storage is blocked

export function found(id: string): void {
  if (seen.has(id)) return;
  seen.add(id);
  const n = markFound(safeStorage('local'), id);
  if (n === null) return;
  const total = SECRETS.length;
  toast(n === total ? `secret found: ${secretName(id)} (${n}/${total}). ${ALL_FOUND_LINE}` : `secret found: ${secretName(id)} (${n}/${total})`, 4200);
  try {
    document.dispatchEvent(new CustomEvent('vesper:secret', { detail: { id, n, total } }));
  } catch {
    /* fine */
  }
}

export function foundIds(): string[] {
  return readFound(safeStorage('local'));
}

/** Jokes heard this visit (chat, terminal, fortune). Five = a secret. */
export function heardJoke(): void {
  const s = safeStorage('session');
  let n = 0;
  try {
    n = (Number(s?.getItem('aat_jokes')) || 0) + 1;
    s?.setItem('aat_jokes', String(n));
  } catch {
    n = 5;
  }
  if (n >= 5) found('jokes');
}
