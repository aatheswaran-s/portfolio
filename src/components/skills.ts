/**
 * Skills section behaviour (Phase 6). Progressive: the HTML shows every domain; this turns it into tabs,
 * locks the radar onto the chosen domain, links chips ↔ blips on hover, and tells Vesper which domain
 * the visitor picked (`vesper:skills`, the companion reacts while he's lurking).
 */
import type { DomainKey } from '../data/skills';

const KEYS: DomainKey[] = ['off', 'def', 'cloud', 'fs'];
const IDLE_CAP = (() => {
  try {
    return matchMedia('(hover: hover)').matches ? 'hover a skill to find it on the radar' : 'tap a skill to find it on the radar';
  } catch {
    return 'hover a skill to find it on the radar';
  }
})();

let done = false;

export function initSkills(): void {
  if (done) return;
  const root = document.querySelector<HTMLElement>('[data-skills]');
  const radar = root?.querySelector<SVGSVGElement>('[data-skills-radar]');
  const tabs = root?.querySelector<HTMLElement>('[data-skills-tabs]');
  const cap = root?.querySelector<HTMLElement>('[data-skills-cap]');
  const hot = root?.querySelector<SVGCircleElement>('[data-skills-hot]');
  if (!root || !radar || !tabs || !cap || !hot) return;
  done = true;

  const tabFor = (k: DomainKey) => tabs.querySelector<HTMLButtonElement>(`[data-domain="${k}"]`);
  const panels = [...root.querySelectorAll<HTMLElement>('[data-panel]')];
  const blips = new Map<string, SVGCircleElement>();
  radar.querySelectorAll<SVGCircleElement>('circle[data-skill]').forEach((c) => blips.set(c.dataset.skill ?? '', c));
  let active: DomainKey = 'def';

  function select(k: DomainKey, opts: { focus?: boolean; byUser?: boolean } = {}): void {
    active = k;
    radar!.setAttribute('data-active', k);
    for (const key of KEYS) {
      const t = tabFor(key);
      if (!t) continue;
      const on = key === k;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && opts.focus) t.focus();
    }
    for (const p of panels) p.hidden = p.dataset.panel !== k;
    highlight(null);
    if (opts.byUser) document.dispatchEvent(new CustomEvent('vesper:skills', { detail: { domain: k } }));
  }

  function highlight(id: string | null): void {
    root!.querySelectorAll('.chip.hot').forEach((c) => c.classList.remove('hot'));
    const blip = id ? blips.get(id) : undefined;
    if (!id || !blip || !id.startsWith(`${active}-`)) {
      hot!.classList.remove('on');
      cap!.textContent = IDLE_CAP;
      return;
    }
    root!.querySelector(`.chip[data-skill="${id}"]`)?.classList.add('hot');
    hot!.setAttribute('cx', blip.getAttribute('cx') ?? '-50');
    hot!.setAttribute('cy', blip.getAttribute('cy') ?? '-50');
    hot!.setAttribute('class', `hot on d-${active}`);
    const chip = root!.querySelector(`.chip[data-skill="${id}"]`);
    const group = chip?.closest('.group')?.querySelector('h4')?.textContent ?? '';
    cap!.textContent = `${chip?.textContent?.trim() ?? ''}${group ? ` · ${group.toLowerCase()}` : ''}`;
  }

  tabs.hidden = false;
  select(active);

  tabs.addEventListener('click', (e) => {
    const t = (e.target as Element).closest<HTMLButtonElement>('[data-domain]');
    if (t) select(t.dataset.domain as DomainKey, { byUser: true });
  });

  // arrow keys move between tabs (WAI-ARIA tabs pattern, automatic activation)
  tabs.addEventListener('keydown', (e) => {
    const i = KEYS.indexOf(active);
    const next =
      e.key === 'ArrowRight' ? KEYS[(i + 1) % KEYS.length]
      : e.key === 'ArrowLeft' ? KEYS[(i + KEYS.length - 1) % KEYS.length]
      : e.key === 'Home' ? KEYS[0]
      : e.key === 'End' ? KEYS[KEYS.length - 1]
      : null;
    if (!next) return;
    e.preventDefault();
    select(next, { focus: true, byUser: true });
  });

  radar.addEventListener('click', (e) => {
    const q = (e.target as Element).closest<SVGElement>('[data-domain]');
    if (q && q.dataset.domain !== active) select(q.dataset.domain as DomainKey, { byUser: true });
  });

  root.addEventListener('pointerover', (e) => {
    const el = (e.target as Element).closest<HTMLElement | SVGElement>('[data-skill]');
    highlight(el?.dataset.skill ?? null);
  });
  root.addEventListener('pointerleave', () => highlight(null));
}
