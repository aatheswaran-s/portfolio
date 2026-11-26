/**
 * Small page flair (owner, Phase 4 UI round): section labels type themselves out, figures count to their
 * value, featured badges tilt toward the cursor, and the contact email gets a copy button.
 * All of it waits for the scroll reveal (Reveal.astro's `.rv` → `.in`) and never touches those classes.
 * Reduced motion / no IntersectionObserver: everything stays exactly as the HTML has it.
 */
import { countSpec, easeOut } from '../lib/count';
import { toast } from './companion/toast';
import { site } from '../data/site';
import { isRecruiter } from '../lib/mode';

const reduced = (): boolean => {
  try {
    return matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

/** Run `cb` once `el` is on screen and (if the scroll reveal manages it) has faded in. */
function whenRevealed(el: Element, cb: () => void): void {
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const rv = el.closest('.rv');
      if (!rv || rv.classList.contains('in')) return void setTimeout(cb, 120);
      const mo = new MutationObserver(() => {
        if (!rv.classList.contains('in')) return;
        mo.disconnect();
        setTimeout(cb, 120);
      });
      mo.observe(rv, { attributes: true, attributeFilter: ['class'] });
    },
    { threshold: 0.2 },
  );
  io.observe(el);
}

/** `$ cat ./certifications` types itself as the section comes in. */
function typeLabels(): void {
  document.querySelectorAll<HTMLElement>('h2.label').forEach((h) => {
    const node = [...h.childNodes].reverse().find((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
    if (!node) return;
    const full = node.textContent ?? '';
    h.setAttribute('aria-label', full.trim()); // screen readers get the whole command, not the typing
    node.textContent = ' ';
    const caret = document.createElement('span');
    caret.className = 'type-caret';
    caret.setAttribute('aria-hidden', 'true');
    whenRevealed(h, () => {
      h.append(caret);
      let i = 1;
      const step = () => {
        node.textContent = full.slice(0, i);
        if (i++ < full.length) setTimeout(step, 24 + Math.random() * 22);
        else setTimeout(() => caret.remove(), 700);
      };
      step();
    });
  });
}

/** Achievements + TryHackMe figures count to their value. */
function countFigures(): void {
  document
    .querySelectorAll<HTMLElement>('section[aria-labelledby="achievements-label"] .figure, #tryhackme .stats .figure')
    .forEach((el) => {
      const spec = countSpec(el.textContent ?? '');
      if (!spec) return;
      const final = el.textContent ?? '';
      el.textContent = spec.format(spec.from);
      whenRevealed(el, () => {
        const t0 = performance.now();
        const ms = 1100;
        const frame = (now: number) => {
          const p = (now - t0) / ms;
          if (p >= 1) return void (el.textContent = final);
          el.textContent = spec.format(spec.from + (spec.to - spec.from) * easeOut(p));
          requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      });
    });
}

/** Featured badges lean toward the cursor (mouse/pen only). */
function tiltBadges(): void {
  try {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  } catch {
    return;
  }
  document.querySelectorAll<HTMLElement>('#tryhackme .badges li').forEach((li) => {
    li.addEventListener('pointermove', (e) => {
      const r = li.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      li.style.setProperty('--ry', `${(x * 22).toFixed(1)}deg`);
      li.style.setProperty('--rx', `${(-y * 22).toFixed(1)}deg`);
    });
    li.addEventListener('pointerleave', () => {
      li.style.setProperty('--ry', '0deg');
      li.style.setProperty('--rx', '0deg');
    });
  });
}

/** A copy button next to the email (shown only where the clipboard API works). */
function copyEmail(): void {
  const btn = document.querySelector<HTMLButtonElement>('[data-copy-email]');
  if (!btn || !site.email || !navigator.clipboard?.writeText) return;
  btn.hidden = false;
  const label = btn.querySelector('[data-copy-label]');
  btn.addEventListener('click', () => {
    navigator.clipboard.writeText(site.email).then(
      () => {
        toast('you copied my email. i like where this is going.');
        btn.dataset.done = '';
        if (label) label.textContent = 'copied';
        setTimeout(() => {
          delete btn.dataset.done;
          if (label) label.textContent = 'copy';
        }, 1800);
      },
      () => toast("couldn't copy. it's right there though."),
    );
  });
}

let done = false;
export function initFlair(): void {
  if (done) return;
  done = true;
  copyEmail();
  if (reduced() || isRecruiter() || !('IntersectionObserver' in window)) return;
  typeLabels();
  countFigures();
  tiltBadges();
}
