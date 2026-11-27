/**
 * Controls Vesper through data attributes + two CSS vars (see the contract in Keeper.astro).
 * Everything here is cosmetic: every DOM call is guarded, and nothing about the visitor is stored.
 */
import type { Expr } from '../../lib/roasts';

export type EyeState = 'normal' | 'dark' | 'flash';

/**
 * Stage directions (DECISIONS §9).
 * away: off stage · idle · block: bars the way with the scythe · point: scythe at the Name row ·
 * peek: head + fingers over the panel edge · duck: gone behind the edge (fingers stay) ·
 * lean: leaning in to read · hide: nervous, crouched behind the edge
 */
export type Pose = 'away' | 'idle' | 'block' | 'point' | 'peek' | 'duck' | 'lean' | 'hide' | 'reap' | 'shield' | 'laptop' | 'read';

/** Poses that aim at a target (`pointAt`): the bony finger, or the scythe (Phase 7). */
export const isAiming = (p: string | null | undefined): boolean => p === 'point' || p === 'reap';

export type Mood = 'calm' | 'menacing' | 'funny' | 'nervous';

/** Jaw shapes: x closed · m pressed (m/b/p) · c small · e mid · a wide · o round. */
export type Viseme = 'x' | 'm' | 'c' | 'e' | 'a' | 'o';

export function visemeFor(ch: string): Viseme {
  const c = ch.toLowerCase();
  if (c === 'a') return 'a';
  if (c === 'o' || c === 'u' || c === 'w') return 'o';
  if (c === 'e' || c === 'i' || c === 'y') return 'e';
  if (c === 'm' || c === 'b' || c === 'p') return 'm';
  if (/\p{L}|\p{N}/u.test(c)) return 'c';
  return 'x'; // space, punctuation, emoji: the jaw closes
}

/** Menacing → funny → nervous (DECISIONS §9). Hiding always wins: that's the recruiter. */
export function moodFor(expr: Expr, pose: Pose): Mood {
  if (pose === 'hide') return 'nervous';
  if (expr === 'angry' || expr === 'sus') return 'menacing';
  if (expr === 'laugh' || expr === 'smirk' || expr === 'surprised') return 'funny';
  if (expr === 'mischief' || expr === 'impressed' || expr === 'nosy') return 'funny';
  return 'calm';
}

/** Pupil offset (viewBox units) for a target `dx, dy` pixels away from the eyes. */
export function gazeOffset(dx: number, dy: number): [number, number] {
  const d = Math.hypot(dx, dy);
  if (!d) return [0, 0];
  const k = Math.min(1, d / 260);
  return [+((dx / d) * 2.6 * k).toFixed(2), +((dy / d) * 2 * k).toFixed(2)];
}

/**
 * Pointing-arm rotation for `point`. The arm is drawn aiming right (0°); positive is down.
 * Clamped so he never points behind himself or dislocates a shoulder (he's 600, be gentle).
 */
export function armAngle(dx: number, dy: number): number {
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (Math.abs(deg) > 90) return deg < 0 ? -70 : 80; // target on his left: reach as far as he can
  return Math.round(Math.min(80, Math.max(-70, deg)));
}

/**
 * Scythe rotation for `reap` (Phase 7). At rest the staff points straight up from the grip (about -94°);
 * rotating clockwise swings the blade away from his face, so the angle is clamped to 24°–150°: up-right to
 * down-right. A target behind him gets the furthest reach, like `armAngle`.
 */
export function reapAngle(dx: number, dy: number): number {
  return Math.min(150, Math.max(24, armAngle(dx, dy) + 94));
}

export interface KeeperCtl {
  el: HTMLElement;
  setExpr(e: Expr): void;
  talk(on: boolean): void;
  /** Called with each character as the bubble types it. */
  mouth(ch: string): void;
  eyes(s: EyeState): void;
  pose(p: Pose): void;
  /**
   * Phase 4: what `point` aims at (and the eyes look at). `null` falls back to the intro's `.i-pointed` row.
   * Calling it again re-aims, e.g. after a scroll.
   */
  pointAt(target: Element | null): void;
}

const reduced = () => {
  try {
    return matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

// Where the eyes and the scythe grip sit in the SVG (fractions of the viewBox 0 -12 220 284).
const EYES = { x: 110 / 220, y: (70 + 12) / 284 };
const SHOULDER = { x: 150 / 220, y: (122 + 12) / 284 };
const GRIP = { x: 179.6 / 220, y: (152 + 12) / 284 };

let mounts = 0;

/**
 * Every mount gets its own SVG ids (k-clip → k-clip-2 …) and `url(#…)` references to match. Two Vespers on
 * one page (the lurking one + the intro on "replay intro") would otherwise share ids, and the intro's copy
 * picked up the hidden one's clip path and vanished.
 */
export function uniqueIds(root: Element, n: number): void {
  const map = new Map<string, string>();
  root.querySelectorAll('[id]').forEach((e) => {
    map.set(e.id, `${e.id}-${n}`);
    e.id = `${e.id}-${n}`;
  });
  if (!map.size) return;
  const swap = (v: string) => v.replace(/url\(#([^)]+)\)/g, (m, id: string) => (map.has(id) ? `url(#${map.get(id)})` : m));
  for (const e of [root, ...Array.from(root.querySelectorAll('*'))]) {
    for (const a of Array.from(e.attributes)) {
      if (a.value.includes('url(#')) a.value = swap(a.value);
      else if ((a.name === 'href' || a.name === 'xlink:href') && map.has(a.value.slice(1))) a.value = `#${map.get(a.value.slice(1))}`;
    }
  }
}

export function mountKeeper(host: HTMLElement): KeeperCtl | null {
  const tpl = document.getElementById('keeper-tpl');
  if (!(tpl instanceof HTMLTemplateElement)) return null;
  const el = (tpl.content.firstElementChild?.cloneNode(true) ?? null) as HTMLElement | null;
  if (!el) return null;
  uniqueIds(el, ++mounts);
  host.append(el);

  let expr: Expr = 'idle';
  let pose: Pose = (el.getAttribute('data-pose') as Pose) ?? 'idle';
  let talking = false;
  let lastMouth = 0;
  const setMood = () => el.setAttribute('data-mood', moodFor(expr, pose));

  // Phase 4: inside a `[data-flip]` host he's mirrored (lurking in the right margin), so screen x runs backwards.
  const flipped = () => !!el.closest('[data-flip]');
  const at = (f: { x: number; y: number }) => {
    const r = el.getBoundingClientRect();
    const fx = flipped() ? 1 - f.x : f.x;
    return { x: r.left + r.width * fx, y: r.top + r.height * f.y, w: r.width };
  };
  let pointEl: Element | null = null;
  const pointed = () => pointEl ?? document.querySelector('.i-pointed');

  /* ---------- gaze: cursor, the field being typed in, or the row he points at ---------- */
  const life = new AbortController();
  const { signal } = life;
  let pointer: { x: number; y: number } | null = null;
  let focusTyping = false; // last thing that happened was typing, not the mouse
  let frame = 0;

  const target = (): { x: number; y: number } | null => {
    if (isAiming(pose)) {
      const row = pointed();
      if (row) {
        const r = row.getBoundingClientRect();
        return { x: r.left + r.width / 3, y: r.top + r.height / 2 };
      }
    }
    const a = document.activeElement;
    if (focusTyping && a instanceof HTMLInputElement && el.parentElement?.closest('.intro')?.contains(a)) {
      // Look at the caret. The intro font is monospace, so ~0.6em per character is close enough.
      const r = a.getBoundingClientRect();
      const fs = parseFloat(getComputedStyle(a).fontSize) || 16;
      return { x: r.left + Math.min(r.width, a.value.length * fs * 0.6), y: r.top + r.height / 2 };
    }
    return pointer;
  };

  const look = () => {
    frame = 0;
    if (!el.isConnected) return life.abort();
    const t = target();
    let gx = 0;
    let gy = 0;
    if (t) {
      const e = at(EYES);
      [gx, gy] = gazeOffset((t.x - e.x) * (flipped() ? -1 : 1), t.y - e.y);
    }
    el.style.setProperty('--gx', String(gx));
    el.style.setProperty('--gy', String(gy));
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(look);
  };

  if (!reduced()) {
    try {
      const opts = { signal, passive: true } as const;
      window.addEventListener(
        'pointermove',
        (e) => {
          if (e.pointerType === 'touch') return;
          pointer = { x: e.clientX, y: e.clientY };
          focusTyping = false;
          schedule();
        },
        opts,
      );
      window.addEventListener(
        'pointerdown',
        (e) => {
          pointer = { x: e.clientX, y: e.clientY };
          focusTyping = false;
          schedule();
        },
        opts,
      );
      document.addEventListener(
        'input',
        () => {
          focusTyping = true;
          schedule();
        },
        opts,
      );
      document.addEventListener(
        'focusin',
        (e) => {
          if (e.target instanceof HTMLInputElement) {
            focusTyping = true;
            schedule();
          }
        },
        opts,
      );
      window.addEventListener('resize', schedule, opts);
    } catch {
      /* no tracking: he just stares ahead */
    }
  }

  /* ---------- the bony finger aims at whatever he's pointing at ---------- */
  const aim = () => {
    if (!isAiming(pose) || !el.isConnected) return;
    try {
      const row = pointed();
      if (!row) return;
      const r = row.getBoundingClientRect();
      if (pose === 'reap') {
        const g = at(GRIP);
        const gx = (r.left + r.width / 3 - g.x) * (flipped() ? -1 : 1);
        el.style.setProperty('--reap', `${reapAngle(gx, r.top + r.height / 2 - g.y)}deg`);
        return;
      }
      const s = at(SHOULDER);
      const dx = (r.left + r.width / 3 - s.x) * (flipped() ? -1 : 1);
      // minus the 3° the whole body leans while pointing
      el.style.setProperty('--arm', `${armAngle(dx, r.top + r.height / 2 - s.y) - 3}deg`);
    } catch {
      /* keep the default angle */
    }
  };

  /* ---------- nobody watching? he ducks. back? he pops up ---------- */
  let before: Pose | null = null;
  try {
    document.addEventListener(
      'visibilitychange',
      () => {
        if (!el.isConnected) return life.abort();
        if (document.hidden) {
          if (pose === 'away' || pose === 'duck') return;
          before = pose;
          ctl.pose('duck');
        } else if (before) {
          const p = before;
          before = null;
          // let the page paint the ducked state first, so the pop-up actually animates
          requestAnimationFrame(() => {
            if (pose === 'duck') ctl.pose(p);
          });
        }
      },
      { signal },
    );
  } catch {
    /* fine, he stays put */
  }

  const ctl: KeeperCtl = {
    el,
    setExpr: (e) => {
      expr = e;
      el.setAttribute('data-expr', e);
      setMood();
    },
    talk: (on) => {
      talking = on;
      if (on) el.setAttribute('data-talking', 'true');
      else {
        el.removeAttribute('data-talking');
        el.setAttribute('data-mouth', 'x');
      }
    },
    mouth: (ch) => {
      if (!talking) return;
      // The bubble types ~60 chars/s. A jaw can't, so change shape at most every 70ms,
      // except punctuation, which always closes it (that's where the pauses are).
      const v = visemeFor(ch);
      const now = performance.now();
      if (v !== 'x' && now - lastMouth < 70) return;
      lastMouth = now;
      el.setAttribute('data-mouth', v);
    },
    eyes: (s) => el.setAttribute('data-eyes', s),
    pose: (p) => {
      // A new stage direction while ducked (tab hidden) is what he pops back up into.
      if (before && p !== 'duck' && document.hidden) {
        before = p;
        return;
      }
      pose = p;
      el.setAttribute('data-pose', p);
      setMood();
      if (isAiming(p)) requestAnimationFrame(() => (aim(), schedule()));
      else schedule();
    },
    pointAt: (t) => {
      pointEl = t;
      if (isAiming(pose)) requestAnimationFrame(() => (aim(), schedule()));
    },
  };
  return ctl;
}
