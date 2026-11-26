/**
 * Vesper on the site (DECISIONS §10). Loaded with a dynamic import once the page is idle (and after the
 * intro, if it plays), so it never competes with first paint. Everything here is cosmetic and guarded.
 */
import './companion.css';
import { Body } from './body';
import { Director } from './director';
import { Tomb } from './tomb';
import { createStore, safeStorage } from '../../lib/storage';
import type { Target } from '../../lib/vesper/answers';

let started = false;

export function start(goto: Target | null = null): void {
  if (started || !document.getElementById('keeper-tpl')) return;
  started = true;

  const store = createStore(safeStorage('local'), safeStorage('session'));
  const name = store.name();
  // recordVisit is cached per tab session, so this reads the visit the boot script already counted
  const returning = store.recordVisit(Date.now()).count > 1;

  const body = new Body();
  if (!body.keeper) return;
  const director = new Director(body, { name, returning });
  const tomb = new Tomb(body, director, name);
  // dev only (stripped from the build): poke at him from DevTools
  if (import.meta.env.DEV) Object.assign(window, { __vesper: { body, director, tomb } });
  // poking him while he lurks (at home, a click opens the tomb instead: tomb.ts)
  body.host.addEventListener('click', () => {
    if (body.place !== 'home') director.poke();
  });
  director.begin();
  if (goto) director.guide(goto);

  // "replay intro" → intro → an answer in the live terminal that goes somewhere
  document.addEventListener('intro:done', (e) => {
    const t = (e as CustomEvent<{ goto?: Target | null }>).detail?.goto;
    if (t) director.guide(t);
  });
}
