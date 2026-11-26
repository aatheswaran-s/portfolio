/** Controls Vesper through data attributes. Works for the Phase 2 placeholder and the Phase 3 character. */
import type { Expr } from '../../lib/roasts';

export type EyeState = 'normal' | 'dark' | 'flash';

/**
 * Stage directions (DECISIONS §9). The placeholder only nudges/scales; Phase 3 draws real poses.
 * away: off stage · idle · block: steps in front of the options · point: scythe at the Name row ·
 * peek: only head over the edge · lean: leaning in to read · hide: nervous, shrinking back
 */
export type Pose = 'away' | 'idle' | 'block' | 'point' | 'peek' | 'lean' | 'hide';

export interface KeeperCtl {
  el: HTMLElement;
  setExpr(e: Expr): void;
  talk(on: boolean): void;
  eyes(s: EyeState): void;
  pose(p: Pose): void;
}

export function mountKeeper(host: HTMLElement): KeeperCtl | null {
  const tpl = document.getElementById('keeper-tpl');
  if (!(tpl instanceof HTMLTemplateElement)) return null;
  const el = (tpl.content.firstElementChild?.cloneNode(true) ?? null) as HTMLElement | null;
  if (!el) return null;
  host.append(el);
  return {
    el,
    setExpr: (e) => el.setAttribute('data-expr', e),
    talk: (on) => (on ? el.setAttribute('data-talking', 'true') : el.removeAttribute('data-talking')),
    eyes: (s) => el.setAttribute('data-eyes', s),
    pose: (p) => el.setAttribute('data-pose', p),
  };
}
