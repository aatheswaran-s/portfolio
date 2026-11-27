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
  const step = () => {
    if (frame >= total) {
      el.textContent = text;
      el.removeAttribute('aria-label');
      delete el.dataset.decoding;
      return;
    }
    el.textContent = scrambleFrame(text, frame++ * speed);
    requestAnimationFrame(step);
  };
  step();
}

export function decodeAll(selector = '[data-decode]'): void {
  document.querySelectorAll<HTMLElement>(selector).forEach(decode);
}
