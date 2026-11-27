/**
 * Header behaviour: a hairline under the bar once the page scrolls, the link for the section group you're
 * reading lit up (aria-current), and the phone menu closing on a pick, Esc or a click outside.
 * Without JS the header still works: plain links + a <details> menu.
 */
import { MODE_EVENT, isRecruiter, setRecruiter } from '../lib/mode';
import { toast } from './companion/toast';

export function initNav(): void {
  const header = document.querySelector<HTMLElement>('.site-header');
  if (!header) return;

  // ---- recruiter view switch (header briefcase, phone menu item, TL;DR's exit button) ----
  const syncMode = () => {
    const on = isRecruiter();
    document.querySelectorAll<HTMLButtonElement>('[data-recruiter-toggle]').forEach((b) => {
      b.setAttribute('aria-pressed', String(on));
      if (b.classList.contains('panel-toggle')) b.textContent = `recruiter view: ${on ? 'on' : 'off'}`;
      else {
        b.setAttribute('aria-label', `Recruiter view: ${on ? 'on' : 'off'}`);
        b.dataset.tip = `recruiter view: ${on ? 'on' : 'off'}`;
        const l = b.querySelector('[data-recruiter-label]');
        if (l) l.textContent = `recruiter: ${on ? 'on' : 'off'}`;
      }
    });
  };
  const toggleMode = (on = !isRecruiter()) => {
    setRecruiter(on);
    toast(on ? 'recruiter view on. the short version is up top. vesper will behave.' : 'recruiter view off. chaos restored.');
    if (on && document.getElementById('tldr')) scrollTo({ top: 0, behavior: 'smooth' });
  };
  document.querySelectorAll('[data-recruiter-toggle]').forEach((b) => b.addEventListener('click', () => toggleMode()));
  document.querySelector('[data-recruiter-exit]')?.addEventListener('click', () => toggleMode(false));
  document.addEventListener(MODE_EVENT, syncMode);
  syncMode();

  const onScroll = () => header.toggleAttribute('data-scrolled', scrollY > 8);
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });

  // ---- Ctrl/Cmd+K jump bar (loaded on first use) ----
  const openPalette = () => {
    import('./palette').then((m) => m.openPalette()).catch(() => {});
  };
  const jump = header.querySelector('[data-jump]');
  jump?.addEventListener('click', openPalette);
  // Macs say ⌘K
  try {
    if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) {
      const kbd = jump?.querySelector('kbd');
      if (kbd) kbd.textContent = '⌘ K';
      jump?.setAttribute('aria-label', 'Jump to a section or page (Command K)');
    }
  } catch {
    /* fine */
  }
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
      if (document.documentElement.classList.contains('intro-on')) return;
      e.preventDefault();
      openPalette();
    }
  });

  // ---- phone menu ----
  const menu = header.querySelector<HTMLDetailsElement>('details.menu');
  if (menu) {
    menu.addEventListener('click', (e) => {
      if ((e.target as Element).closest('a')) menu.open = false;
    });
    document.addEventListener('click', (e) => {
      if (menu.open && !menu.contains(e.target as Node)) menu.open = false;
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.open) {
        menu.open = false;
        menu.querySelector('summary')?.focus();
      }
    });
  }

  // ---- scroll progress as a radar range (homepage, Phase 6) ----
  const rangeBar = header.querySelector<HTMLElement>('[data-range-bar]');
  const rangeText = header.querySelector<HTMLElement>('[data-range]');
  if (rangeBar && rangeText) {
    let queued = false;
    const update = () => {
      queued = false;
      const max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
      const sections = [...document.querySelectorAll<HTMLElement>('main > section')].filter((s) => s.offsetParent !== null);
      const passed = sections.filter((s) => s.getBoundingClientRect().top < innerHeight * 0.35).length;
      rangeBar.style.setProperty('--p', p.toFixed(3));
      rangeText.textContent = `range ${Math.round(p * 100)}% · sector ${passed}/${sections.length}`;
    };
    const queue = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue, { passive: true });
    update();
  }

  // ---- which group are we in ----
  const links = Array.from(header.querySelectorAll<HTMLAnchorElement>('a[data-spy]'));
  if (!links.length || !('IntersectionObserver' in window)) return;
  const owner = new Map<Element, string>();
  for (const a of links) {
    const key = a.getAttribute('href') ?? '';
    try {
      document.querySelectorAll(a.dataset.spy!).forEach((s) => owner.set(s, key));
    } catch {
      /* bad selector: that link just never lights up */
    }
  }
  const visible = new Set<Element>();
  let pinned: string | null = null;
  const unpin = () => (pinned = null);
  for (const a of header.querySelectorAll<HTMLAnchorElement>('a[data-spy]')) {
    a.addEventListener('click', () => {
      pinned = a.getAttribute('href');
      requestAnimationFrame(pick);
    });
  }
  addEventListener('wheel', unpin, { passive: true });
  addEventListener('touchmove', unpin, { passive: true });
  addEventListener('keydown', (e) => {
    if (/^(Arrow|Page|Home|End| )/.test(e.key)) unpin();
  });
  const pick = () => {
    // the section crossing the reading line (just under the header) wins; else the topmost visible one
    let best: Element | null = null;
    let bestTop = Infinity;
    for (const s of visible) {
      const r = s.getBoundingClientRect();
      if (r.top <= innerHeight * 0.35 && r.bottom > innerHeight * 0.35) {
        best = s;
        break;
      }
      if (r.top < bestTop) {
        bestTop = r.top;
        best = s;
      }
    }
    // at the very bottom (the page can't scroll contact up to the reading line), contact wins
    const contact = document.querySelector('#contact');
    if (contact && innerHeight + scrollY >= document.documentElement.scrollHeight - 4 && contact.getBoundingClientRect().top < innerHeight * 0.8) best = contact;
    // …unless they just clicked a link: that one stays lit until they scroll by themselves
    const key = pinned ?? (best ? owner.get(best) : undefined);
    for (const a of links) {
      if (a.getAttribute('href') === key) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    }
  };
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) visible.add(e.target);
      else visible.delete(e.target);
    }
    pick();
  });
  owner.forEach((_, s) => io.observe(s));
  addEventListener('scroll', () => requestAnimationFrame(pick), { passive: true });
}
