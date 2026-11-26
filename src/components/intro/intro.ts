/**
 * Homepage boot (tiny, runs on every visit): counts the visit, sets the greeting, and decides whether the
 * intro plays. The intro itself (`./play`) is only downloaded when it does.
 * The inline head script has already added `intro-pending` to <html> if it will, so there's no flash.
 */
import { createStore, safeStorage } from '../../lib/storage';
import { classifyReferrer } from '../../lib/probes/referrer';
import { returningGreeting } from '../../lib/greeting';

function setGreeting(text: string): void {
  const el = document.querySelector('[data-greeting-name]');
  if (el) el.textContent = text;
}

export function boot(): void {
  const html = document.documentElement;
  const store = createStore(safeStorage('local'), safeStorage('session'));
  const visit = store.recordVisit(Date.now());
  const referrer = classifyReferrer(document.referrer, location.hostname);

  let running = false;
  const start = async () => {
    if (running) return;
    running = true;
    let goto: string | null = null;
    try {
      const { play } = await import('./play');
      const res = await play(store, visit, referrer);
      goto = res.goto;
      setGreeting(res.name ? `hi, ${res.name}` : 'hi, there');
      if (res.recruiter) {
        const { setRecruiter } = await import('../../lib/mode');
        setRecruiter(true);
      }
    } catch (e) {
      console.error(e);
      html.classList.remove('intro-pending', 'intro-on');
    } finally {
      running = false;
      // Vesper's companion waits for this (DECISIONS §10); `goto` = an answer that goes somewhere.
      document.dispatchEvent(new CustomEvent('intro:done', { detail: { goto } }));
    }
  };

  const replay = document.querySelector<HTMLButtonElement>('[data-replay-intro]');
  if (replay) {
    replay.hidden = false;
    replay.addEventListener('click', () => void start());
  }

  if (store.seen() || html.dataset.mode === 'recruiter') {
    // recruiter view skips the intro; someone new arriving that way hasn't been here before
    setGreeting(store.seen() ? returningGreeting(store.name(), visit) : 'hi, there');
    html.classList.remove('intro-pending');
  } else {
    void start();
  }
}
