/**
 * The brief's §9 small extras, on every page: toasts (copying the email, downloading the résumé), the idle
 * tab title, the DevTools console message with a global `hireMe()`, the konami code, and the season/night
 * moods. Tiny and eager. Only the secrets list (secrets.ts) is stored, in the visitor's own browser.
 */
import { site } from '../../data/site';
import { toast } from './toast';
import { found } from './found';
import { seasonFor, type Season } from '../../lib/vesper/lines';

export { toast } from './toast';
const mailto = () =>
  `mailto:${site.email}?subject=${encodeURIComponent("We'd like to hire you")}&body=${encodeURIComponent('Hi Aatheswaran,\n\n')}`;

export function hire(): void {
  location.href = mailto();
}

function consoleMessage(): void {
  const art = [
    ' ▄▀█ ▄▀█ ▀█▀ █░█ █▀▀ █▀ █░█░█ ▄▀█ █▀█ ▄▀█ █▄░█',
    ' █▀█ █▀█ ░█░ █▀█ ██▄ ▄█ ▀▄▀▄▀ █▀█ █▀▄ █▀█ █░▀█',
  ].join('\n');
  try {
    console.log(`%c${art}`, 'color:#7aa2ff;font-family:monospace;line-height:1.2');
    console.log(
      "%cblue team, cloud, and a skeleton who reads your browser out loud.\n" +
        'found a bug? /.well-known/security.txt\n' +
        'hiring? type %chireMe()%c and press enter.',
      'color:#a9acc4;font-family:monospace',
      'color:#8be28b;font-family:monospace',
      'color:#a9acc4;font-family:monospace',
    );
  } catch {
    /* no console */
  }
  try {
    Object.defineProperty(window, 'hireMe', {
      value: () => {
        found('hireme');
        hire();
        return 'opening your mail app. good choice.';
      },
      configurable: true,
    });
  } catch {
    /* fine */
  }
}

function idleTitle(): void {
  let saved = document.title;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      saved = document.title;
      document.title = '⚠ session idle…';
    } else if (document.title === '⚠ session idle…') {
      document.title = saved;
    }
  });
}

function toasts(): void {
  document.addEventListener('copy', () => {
    try {
      const sel = String(document.getSelection() ?? '');
      if (site.email && sel.includes(site.email)) toast('you copied my email. i like where this is going.');
    } catch {
      /* fine */
    }
  });
  document.addEventListener('click', (e) => {
    const a = (e.target as Element | null)?.closest?.('a[href]');
    if (a && a.getAttribute('href') === site.resume) toast("résumé downloaded. that's 80% of an offer.");
  });
}

/** ↑ ↑ ↓ ↓ ← → ← → b a, anywhere outside a text field. */
function konami(): void {
  const code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let i = 0;
  document.addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    i = k === code[i] ? i + 1 : k === code[0] ? 1 : 0;
    if (i === code.length) {
      i = 0;
      found('konami');
      document.dispatchEvent(new CustomEvent('vesper:konami'));
    }
  });
}

let done = false;
export function initExtras(): void {
  if (done) return;
  done = true;
  idleTitle();
  toasts();
  consoleMessage();
  konami();
  moods();
}

/**
 * Season + night, from the browser's own clock (golden rule: confirmed, not guessed). They go on <html> so
 * every Vesper on the page picks them up: a pumpkin-orange or diwali-gold lantern, snow on the tomb in
 * December, a brighter lantern at night. `?season=halloween|diwali|december` previews one.
 */
export function moods(): void {
  try {
    const now = new Date();
    const html = document.documentElement;
    const forced = new URLSearchParams(location.search).get('season');
    const season: Season | null = forced === 'halloween' || forced === 'diwali' || forced === 'december' ? forced : seasonFor(now);
    if (season) html.dataset.season = season;
    if (now.getHours() < 5) {
      html.dataset.night = '';
      found('night');
    }
  } catch {
    /* fine */
  }
}
