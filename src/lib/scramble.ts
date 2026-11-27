/**
 * Title decode (Phase 6, docs/PHASE-6.md §5): letters scramble through glyphs, then settle into the real
 * text, left to right. Used once per title on case (and later writeup) pages, never on paragraphs.
 * Screen readers get the real text the whole time (aria-label). Skipped under reduced motion and in
 * recruiter view.
 */
import { isRecruiter } from './mode';

const GLYPHS = '!<>-_\\/[]{}=+*^?#01';

/** The text after `frame` frames: characters before the settle line are final, the rest are glyphs. */
export function scrambleFrame(text: string, frame: number, random: () => number = Math.random): string {
  return [...text]
    .map((ch, i) => (ch === ' ' || frame > i * 1.6 + 8 ? ch : GLYPHS[Math.floor(random() * GLYPHS.length)]!))
    .join('');
}

export function decode(el: HTMLElement, speed = 1): void {
  if (el.dataset.decoding) return; // mid-decode: the text on screen is glyphs, never read it back
  const text = el.dataset.text ?? el.textContent ?? '';
  if (!text.trim()) return;
  // Phase 7 bug fix: a speed of 0 (or junk) never advanced, so the title stayed scrambled for good
  if (!Number.isFinite(speed) || speed <= 0) speed = 1;
  try {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || isRecruiter()) return;
  } catch {
    return;
  }
  el.dataset.text = text;
  el.dataset.decoding = '1';
  el.setAttribute('aria-label', text);
  const total = Math.ceil((text.length * 1.6 + 10) / speed);
  let frame = 0;
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    el.textContent = text;
    el.removeAttribute('aria-label');
    delete el.dataset.decoding;
  };
  const step = () => {
    if (finished) return;
    if (frame >= total) return finish();
    el.textContent = scrambleFrame(text, frame++ * speed);
    requestAnimationFrame(step);
  };
  // safety net: whatever happens to animation frames (hidden tab, a page change mid-decode), the real
  // title is on screen within a couple of seconds
  setTimeout(finish, Math.min(3000, total * 34 + 400));
  addEventListener('pagehide', finish, { once: true });
  step();
}

/** Every `[data-decode]` once. (Not `.forEach(decode)`: forEach's index would become the speed.) */
export function decodeAll(selector = '[data-decode]'): void {
  document.querySelectorAll<HTMLElement>(selector).forEach((el) => decode(el));
}
