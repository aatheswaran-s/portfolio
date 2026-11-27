/**
 * Light / dark (Phase 7, docs/PHASE-7.md §1). Dark is the default for everyone; the header's sun/moon switch
 * appears once no intro is pending or playing. The choice lives in localStorage `aat_theme` (the visitor's own
 * browser only) and the inline head script applies it before paint. State: `<html data-theme="light">`.
 *
 * Events:
 *   - THEME_EVENT (`aat:theme`, detail { light }): the visitor flipped the switch. Vesper reacts to this one.
 *   - THEME_APPLIED (`aat:theme-applied`): the colours changed for any reason (incl. the intro's dark hold),
 *     so canvas drawings can re-read the tokens.
 */
export const THEME_KEY = 'aat_theme';
export const THEME_EVENT = 'aat:theme';
export const THEME_APPLIED = 'aat:theme-applied';

export type Theme = 'dark' | 'light';

const META_BG: Record<Theme, string> = { dark: '#07080F', light: '#EEF0F7' };

/** Pure: what a stored value means. Anything but "light" is dark. */
export function themeFrom(stored: string | null | undefined): Theme {
  return stored === 'light' ? 'light' : 'dark';
}

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

export function isLight(): boolean {
  return currentTheme() === 'light';
}

function stored(): Theme {
  try {
    return themeFrom(localStorage.getItem(THEME_KEY));
  } catch {
    return 'dark';
  }
}

/** Colours only: the attribute + the two meta tags. */
function paint(t: Theme): void {
  const html = document.documentElement;
  if (t === 'light') html.dataset.theme = 'light';
  else delete html.dataset.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', META_BG[t]);
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', t);
  document.dispatchEvent(new CustomEvent(THEME_APPLIED, { detail: { light: t === 'light' } }));
}

/** The visitor's choice: paint, remember, tell Vesper. */
export function setTheme(t: Theme): void {
  if (t === currentTheme()) return;
  paint(t);
  try {
    if (t === 'light') localStorage.setItem(THEME_KEY, 'light');
    else localStorage.removeItem(THEME_KEY);
  } catch {
    /* blocked storage: it lasts for this page */
  }
  document.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: { light: t === 'light' } }));
}

/**
 * The intro is always dark ("replay intro" in light mode): go dark without saving or telling Vesper, and
 * get a function that puts the visitor's choice back.
 */
export function holdDark(): () => void {
  const before = currentTheme();
  if (before === 'dark') return () => {};
  paint('dark');
  return () => paint(stored());
}

let wired = false;

/** Every page: wire the header switch and show it once the intro is out of the way. */
export function initTheme(): void {
  if (wired) return;
  wired = true;
  const html = document.documentElement;
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]'));
  const sync = () => {
    const light = isLight();
    for (const b of buttons) {
      b.setAttribute('aria-pressed', String(light));
      const label = light ? 'Switch to dark mode' : 'Switch to light mode';
      b.setAttribute('aria-label', label);
      b.title = label;
      const text = b.querySelector('[data-theme-label]');
      if (text) text.textContent = light ? 'dark mode' : 'light mode';
    }
  };
  const introUp = () => html.classList.contains('intro-pending') || html.classList.contains('intro-on');
  const show = () => {
    if (introUp()) return;
    // a light choice made on an earlier visit, while the intro (always dark) was pending: apply it now
    if (stored() === 'light' && !isLight()) paint('light');
    for (const b of buttons) b.hidden = false;
    sync();
  };
  for (const b of buttons) {
    b.addEventListener('click', () => {
      setTheme(isLight() ? 'dark' : 'light');
      sync();
    });
  }
  document.addEventListener(THEME_APPLIED, sync);
  if (introUp()) {
    const mo = new MutationObserver(() => {
      if (introUp()) return;
      mo.disconnect();
      show();
    });
    mo.observe(html, { attributes: true, attributeFilter: ['class'] });
  } else show();
}
