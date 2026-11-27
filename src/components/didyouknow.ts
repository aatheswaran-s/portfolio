/**
 * The "did you know?" box (Phase 7): starts on a random incident, "another one" walks a shuffled deck
 * (incidents first) without repeats until it wraps. Every fact shown is noted for this visit, so Vesper
 * doesn't repeat it while lurking. textContent only.
 */
import { factDeck, markSeen, type Fact } from '../lib/vesper/facts';
import { safeStorage } from '../lib/storage';

let done = false;

export function initDidYouKnow(): void {
  if (done) return;
  const root = document.querySelector<HTMLElement>('[data-dyk]');
  const text = root?.querySelector<HTMLElement>('[data-dyk-text]');
  const year = root?.querySelector<HTMLElement>('[data-dyk-year]');
  const source = root?.querySelector<HTMLAnchorElement>('[data-dyk-source]');
  const next = root?.querySelector<HTMLButtonElement>('[data-dyk-next]');
  if (!root || !text || !year || !source || !next) return;
  done = true;
  const session = safeStorage('session');
  let reduced = false;
  try {
    reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    /* fine */
  }

  let deck = factDeck();
  let i = 0;
  const show = (f: Fact) => {
    text.textContent = f.text;
    year.textContent = String(f.year);
    source.href = f.source;
    markSeen(session, f.id);
  };
  show(deck[0]!);

  next.hidden = false;
  next.addEventListener('click', () => {
    i++;
    if (i >= deck.length) {
      deck = factDeck();
      i = 0;
    }
    const f = deck[i]!;
    if (reduced) return show(f);
    text.classList.add('swap');
    setTimeout(() => {
      show(f);
      text.classList.remove('swap');
    }, 220);
  });
}
