/**
 * Recruiter view (owner, Phase 4): a calm mode for people hiring. No intro on later visits, Vesper stays in
 * his tomb, no typing/counting flourishes, and a TL;DR panel at the top of the homepage.
 * State: `<html data-mode="recruiter">`, remembered in localStorage `aat_mode`. `?r=1` turns it on (a link
 * for job applications), `?r=0` turns it off. The homepage's inline head script applies it before paint.
 */
export const MODE_KEY = 'aat_mode';
export const MODE_EVENT = 'aat:mode';

/** Pure: what the URL asks for (`?r=1` on, `?r=0` off, else nothing). */
export function modeFromQuery(search: string): boolean | null {
  const r = new URLSearchParams(search).get('r');
  return r === '1' ? true : r === '0' ? false : null;
}

export function isRecruiter(): boolean {
  return document.documentElement.dataset.mode === 'recruiter';
}

export function setRecruiter(on: boolean, announce = true): void {
  const html = document.documentElement;
  if (on) html.dataset.mode = 'recruiter';
  else delete html.dataset.mode;
  try {
    if (on) localStorage.setItem(MODE_KEY, 'recruiter');
    else localStorage.removeItem(MODE_KEY);
  } catch {
    /* blocked storage: it lasts for this page */
  }
  if (announce) document.dispatchEvent(new CustomEvent(MODE_EVENT, { detail: { on } }));
}

/** Every page, as early as possible: the URL wins, then what was remembered. */
export function initMode(): void {
  try {
    const q = modeFromQuery(location.search);
    if (q !== null) return setRecruiter(q, false);
    if (localStorage.getItem(MODE_KEY) === 'recruiter') document.documentElement.dataset.mode = 'recruiter';
  } catch {
    /* fine */
  }
}
