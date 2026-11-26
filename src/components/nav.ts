/**
 * Header behaviour: a hairline under the bar once the page scrolls, the link for the section group you're
 * reading lit up (aria-current), and the phone menu closing on a pick, Esc or a click outside.
 * Without JS the header still works: plain links + a <details> menu.
 */
export function initNav(): void {
  const header = document.querySelector<HTMLElement>('.site-header');
  if (!header) return;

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
