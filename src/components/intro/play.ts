/**
 * The intro itself. Loaded with a dynamic import only when it's going to play (first visit or
 * "replay intro"), so returning visitors never download it (DECISIONS §9 weight budget).
 */
import { buildUI } from './ui';
import { runFlow, startProbes, type Ctx, type Outcome } from './flow';
import { Sequencer, isAborted } from '../../lib/sequencer';
import { tabBackLine } from '../../lib/roasts';
import { trackTabAway } from '../../lib/probes/behaviour';
import type { Store } from '../../lib/storage';
import type { ReferrerResult } from '../../lib/probes/referrer';
import type { VisitSnapshot } from '../../lib/probes/visits';
import type { Target } from '../../lib/vesper/answers';
import { holdDark } from '../../lib/theme';

const html = document.documentElement;
const reducedMotion = () => {
  try {
    return matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

/** The page behind the overlay: hidden from view, focus and screen readers while the intro runs. */
function pageParts(): HTMLElement[] {
  return Array.from(document.body.children).filter(
    (el): el is HTMLElement => el instanceof HTMLElement && !el.classList.contains('intro') && !el.classList.contains('bg'),
  );
}

function glitch(): void {
  if (reducedMotion()) return;
  const parts = pageParts();
  parts.forEach((el) => el.classList.add('i-glitch'));
  setTimeout(() => parts.forEach((el) => el.classList.remove('i-glitch')), 750);
}

export interface PlayResult {
  name: string;
  /** Where an answer in the live terminal wants to take them (DECISIONS §9). */
  goto: Target | null;
  /** They came through the recruiter door: switch the site to recruiter view. */
  recruiter: boolean;
}

export async function play(store: Store, visit: VisitSnapshot, referrer: ReferrerResult | null): Promise<PlayResult> {
  const seq = new Sequencer({ reduced: reducedMotion() });
  const ui = buildUI(seq);
  const listeners = new AbortController();
  const parts = pageParts();

  // Coming back to the tab mid-intro gets called out on the spot.
  const tabs = trackTabAway(document, undefined, (times) => {
    if (seq.aborted) return;
    if (ui.keeper?.el.getAttribute('data-pose') === 'away') ui.keeper.pose('idle');
    const l = tabBackLine(times);
    ui.bubble.interject(l.text, l.expr);
  });

  // the intro is always dark, even on "replay intro" in light mode (Phase 7)
  const releaseTheme = holdDark();
  html.classList.add('intro-on');
  html.classList.remove('intro-pending');
  parts.forEach((el) => (el.inert = true));
  window.scrollTo(0, 0);

  const ctx: Ctx = {
    seq,
    ui,
    probes: startProbes(),
    visit,
    referrer,
    tabs,
    ffBlocked: false,
    b: { choice: null, decisionMs: null, recruiterHoverMs: 0, typing: null, nameRaw: '' },
    name: '',
    refused: false,
  };

  ui.skip.addEventListener('click', () => seq.abort(), { signal: listeners.signal });
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') seq.abort();
    },
    { signal: listeners.signal },
  );
  // Clicking anywhere that isn't a control fast-forwards ×4.
  ui.root.addEventListener(
    'click',
    (e) => {
      if (ctx.ffBlocked || ui.stage.dataset.mode !== 'scan') return;
      if ((e.target as Element).closest('button, input, a, label, form')) return;
      if (seq.speed === 1) {
        seq.fastForward();
        ui.hint.textContent = 'speed ×4';
      }
    },
    { signal: listeners.signal },
  );

  let outcome: Outcome | null = null;
  try {
    outcome = await runFlow(ctx);
  } catch (e) {
    if (!isAborted(e)) console.error(e);
  }

  // Teardown. Visitor data stays in memory and dies here, except the cleaned first name.
  seq.abort();
  listeners.abort();
  tabs.stop();
  store.markSeen();
  if (outcome?.name) store.setName(outcome.name);
  // they played the whole thing as a visitor: switching to recruiter view later feels like betrayal to Vesper
  if (outcome?.kind === 'done' && !outcome.recruiter) {
    try {
      localStorage.setItem('aat_played', '1');
    } catch {
      /* fine */
    }
  }

  parts.forEach((el) => (el.inert = false));
  ui.root.classList.add('i-out');
  const remove = () => {
    ui.root.remove();
    releaseTheme();
    html.classList.remove('intro-on');
  };
  if (reducedMotion()) remove();
  else setTimeout(remove, 260);
  if (outcome) glitch();

  const h1 = document.getElementById('name');
  if (h1) {
    h1.setAttribute('tabindex', '-1');
    h1.focus({ preventScroll: true });
  }
  return { name: outcome?.name ?? '', goto: outcome?.goto ?? null, recruiter: !!outcome?.recruiter };
}
