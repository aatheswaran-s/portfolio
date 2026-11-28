/**
 * Vesper's body on the site (DECISIONS §10): one keeper instance (the Phase 3 template via mountKeeper) in a
 * fixed host that glides between margin spots, the bottom-left screen edge and his tomb.
 * Text always goes in with textContent.
 */
import { isAiming, mountKeeper, type KeeperCtl, type Pose } from '../keeper/keeper';
import type { Expr } from '../../lib/roasts';
import type { Beat } from '../../lib/vesper/lines';
import { ASPECT, EDGE, EDGE_RAISED, edgeSpot, flightPath, type Bounds, type Point, hasLane, laneSpot, lanes, sideFor, type Lanes, type Spot } from '../../lib/vesper/geometry';

export type Place = 'margin' | 'edge' | 'home';

export const reducedMotion = (): boolean => {
  try {
    return matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

export const sleep = (ms: number, signal?: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const t = setTimeout(() => {
      signal?.removeEventListener('abort', stop);
      resolve();
    }, ms);
    const stop = () => {
      clearTimeout(t);
      reject(signal?.reason);
    };
    signal?.addEventListener('abort', stop, { once: true });
  });

/** Dramatic faces get the scythe. */
const DRAMATIC = new Set<Expr>(['angry', 'sus', 'mischief', 'vigilant']);

/**
 * Phase 7 (docs/PHASE-7.md §8): pointing at something, he uses the scythe for dramatic lines and about one
 * in three of the rest; otherwise the bony finger.
 */
export function aimPose(beat: Pick<Beat, 'expr'>, random: () => number = Math.random): Pose {
  return DRAMATIC.has(beat.expr) || random() < 1 / 3 ? 'reap' : 'point';
}

/** How long a line stays up once typed. */
const holdFor = (text: string) => Math.min(4200, 1600 + text.length * 28);

/** Tomb geometry (px). The stone's top edge is where he grips and peeks. */
export function tombSize(vw: number): { w: number; h: number; right: number } {
  return vw < 560 ? { w: 64, h: 50, right: 10 } : { w: 80, h: 60, right: 18 };
}

export class Body {
  readonly host: HTMLElement;
  private inner: HTMLElement;
  readonly bubble: HTMLElement;
  private bubbleText: HTMLElement;
  keeper: KeeperCtl | null;
  place: Place = 'home';
  private spot: Spot = { x: 0, y: 0, w: 96, side: 'left' };
  private gen = 0;
  /** At the screen edge: risen out of the corner to talk. */
  private raised = false;
  /** The last placement actually moved him (so there's a glide to wait for). */
  private moved = false;
  private moveMs = 0;
  private anim: Animation | null = null;
  /** What he's pointing at right now. */
  private target: Element | null = null;
  private lagTimer = 0;
  private lastY = 0;
  readonly reduced = reducedMotion();
  /** Something new to say: lets the lurk loop know a line was cut off. */
  onSpeak: ((text: string) => void) | null = null;

  constructor() {
    this.inner = document.createElement('div');
    this.inner.className = 'v-body';
    this.host = document.createElement('div');
    this.host.className = 'v-host';
    this.host.setAttribute('aria-hidden', 'true');
    this.host.append(this.inner);

    this.bubbleText = document.createElement('p');
    this.bubbleText.className = 'v-bubble-text';
    const name = document.createElement('span');
    name.className = 'v-bubble-name';
    name.textContent = 'vesper';
    this.bubble = document.createElement('div');
    this.bubble.className = 'v-bubble';
    this.bubble.hidden = true;
    this.bubble.append(name, this.bubbleText);

    document.body.append(this.host, this.bubble);
    // Phase 7 (owner: long facts were cut off): whenever the bubble grows, keep it fully on screen
    try {
      new ResizeObserver(() => this.keepOnScreen()).observe(this.bubble);
    } catch {
      /* old browser: the bubble just sits where it's placed */
    }
    this.keeper = mountKeeper(this.inner);
    this.keeper?.pose('duck');

    if (!this.reduced) {
      // Fast scrolling: he lags a beat behind, then floats back (one transform, CSS does the easing).
      this.lastY = scrollY;
      addEventListener(
        'scroll',
        () => {
          if (this.place !== 'margin') return;
          const dy = scrollY - this.lastY;
          this.lastY = scrollY;
          this.inner.style.setProperty('--lag', `${Math.max(-34, Math.min(34, -dy * 0.6))}px`);
          clearTimeout(this.lagTimer);
          this.lagTimer = window.setTimeout(() => this.inner.style.setProperty('--lag', '0px'), 120);
        },
        { passive: true },
      );
    }
  }

  /* ---------- layout ---------- */

  lanes(): Lanes {
    const main = document.querySelector('main') ?? document.body;
    const r = main.getBoundingClientRect();
    const cs = getComputedStyle(main);
    return lanes(innerWidth, r.left + (parseFloat(cs.paddingLeft) || 0), r.right - (parseFloat(cs.paddingRight) || 0));
  }

  /** margin if there's a real margin on this screen, else the bottom-left edge. */
  lurkPlace(): Exclude<Place, 'home'> {
    return hasLane(this.lanes()) ? 'margin' : 'edge';
  }

  /** Where he is on screen right now (mid-flight included), or null before he's been placed. */
  private where(): Point | null {
    const src = this.anim?.playState === 'running' ? getComputedStyle(this.host).translate : this.host.style.translate;
    const m = /(-?[\d.]+)px\s+(-?[\d.]+)px/.exec(src || '');
    return m ? { x: +m[1]!, y: +m[2]! } : null;
  }

  /** Where a flight may wander: inside his margin when he stays in it, anywhere on screen when he crosses. */
  private flightBox(from: Point, spot: Spot, place: Place): Bounds {
    const vw = innerWidth;
    const hh = spot.w * ASPECT;
    const box = { minX: 0, maxX: vw - spot.w, minY: 40, maxY: Math.max(40, innerHeight - hh * 0.6) };
    if (place === 'margin' && this.place === 'margin') {
      const l = this.lanes();
      const sameSide = spot.side === 'left' ? from.x < l.left : from.x > vw - l.right - spot.w;
      if (sameSide) {
        if (spot.side === 'left') box.maxX = Math.max(0, l.left - spot.w);
        else box.minX = Math.min(box.maxX, vw - l.right);
      }
    }
    return box;
  }

  private apply(spot: Spot, place: Place, wander = 1): void {
    const tr = `${spot.x}px ${spot.y}px`;
    const h = this.host.style;
    this.moved = h.translate !== tr || h.width !== `${spot.w}px`;
    const from = this.where();
    this.moveMs = this.moved ? (place === 'edge' ? 500 : 1500) : 0;
    // whatever happens next, an old flight mustn't keep dragging him somewhere else
    if (this.moved) this.anim?.cancel();
    // a meandering flight, not a straight glide (margin + home; the phone corner just rises and sinks)
    if (this.moved && from && place !== 'edge' && !this.reduced && !this.host.classList.contains('v-instant')) {
      try {
        const { frames, ms } = flightPath(from, { x: spot.x, y: spot.y }, this.flightBox(from, spot, place), Math.random, wander);
        this.anim?.cancel();
        this.anim = this.host.animate(
          frames.map((f) => ({ translate: `${f.x}px ${f.y}px`, rotate: `${f.rot}deg` })),
          { duration: ms, easing: 'cubic-bezier(0.42, 0, 0.32, 1)' },
        );
        this.moveMs = ms;
        // mid-flight he's behind the content; settled in his margin he can be poked
        this.host.dataset.flying = '';
        // which way the robe streams: behind him, mirrored with him when he faces left from the right margin
        const heading = Math.max(-1, Math.min(1, (spot.x - from.x) / 150)) * (spot.side === 'right' ? -1 : 1);
        this.host.style.setProperty('--trail', heading.toFixed(2));
        const landed = () => delete this.host.dataset.flying;
        this.anim.addEventListener('finish', landed);
        this.anim.addEventListener('cancel', landed);
      } catch {
        /* no Web Animations: the CSS fallback just places him */
      }
    }
    this.spot = spot;
    this.place = place;
    h.translate = tr;
    h.width = `${spot.w}px`;
    // Only the edge clips him at the screen bottom; elsewhere the tomb stone / nothing is in front.
    h.height = place === 'edge' ? `${Math.round(spot.w * ASPECT * (this.raised ? EDGE_RAISED : EDGE))}px` : `${Math.round(spot.w * ASPECT)}px`;
    this.host.dataset.place = place;
    if (spot.side === 'right') this.host.dataset.flip = '';
    else delete this.host.dataset.flip;
    this.placeBubble();
  }

  /** Glide to a margin spot (near `target` if given) or to the edge, depending on the screen. */
  toLurk(target: Element | null = null, rand = Math.random()): void {
    if (this.lurkPlace() === 'edge') return this.apply(edgeSpot(innerWidth, innerHeight, this.raised), 'edge');
    const l = this.lanes();
    const r = target?.getBoundingClientRect() ?? null;
    const side = r ? sideFor(l, r.left + r.width / 2, innerWidth) : this.place === 'margin' ? this.spot.side : sideFor(l, null, innerWidth);
    // on his way to point at something he flies with purpose; otherwise he meanders
    this.apply(laneSpot(l, side, innerWidth, innerHeight, r ? r.top + r.height / 2 : null, rand), 'margin', r ? 0.35 : 1);
  }

  /** Drift: same lane, new height; now and then the other margin. */
  drift(): void {
    if (this.place !== 'margin') return;
    const l = this.lanes();
    let side = this.spot.side;
    const other = side === 'left' ? 'right' : 'left';
    if (Math.random() < 0.22 && l[other] >= 100) side = other;
    this.apply(laneSpot(l, side, innerWidth, innerHeight, null, Math.random()), 'margin');
  }

  /** Poked one time too many: off to the other margin (or the far end of this one). */
  flee(): void {
    if (this.place !== 'margin') return;
    const l = this.lanes();
    const other = this.spot.side === 'left' ? 'right' : 'left';
    const side = l[other] >= 100 ? other : this.spot.side;
    const far = this.spot.y < innerHeight / 2 ? 0.95 : 0.05;
    this.apply(laneSpot(l, side, innerWidth, innerHeight, null, far), 'margin');
  }

  toHome(): void {
    const t = tombSize(innerWidth);
    const w = Math.round(t.w * 1.18);
    const hh = w * ASPECT;
    const x = Math.round(innerWidth - t.right - t.w / 2 - w / 2);
    // grip line (EDGE) sits a few px under the top of the stone
    const y = Math.round(innerHeight - t.h + 5 - hh * EDGE);
    this.apply({ x, y, w, side: 'left' }, 'home');
  }

  /** Re-place after a resize. */
  relayout(): void {
    if (this.place === 'home') this.toHome();
    else if (this.place === 'edge' || this.lurkPlace() === 'edge') this.toLurk();
    else this.apply(laneSpot(this.lanes(), this.spot.side, innerWidth, innerHeight, null, 0.4), 'margin');
  }

  /** Resolves once a glide has (about) finished; quickly if he didn't move. */
  settle(signal?: AbortSignal): Promise<void> {
    return sleep(this.reduced ? 0 : this.moved ? this.moveMs + 100 : 200, signal);
  }

  /** Mid-flight right now. */
  flying(): boolean {
    return this.anim?.playState === 'running';
  }

  /** At the screen edge he rises to talk and sinks back to peeking after. */
  private rise(on: boolean): void {
    if (this.raised === on) return;
    this.raised = on;
    if (this.place !== 'edge') return;
    this.apply(edgeSpot(innerWidth, innerHeight, on), 'edge');
    // the arm was aimed from where he started; aim again once he's up
    if (on) setTimeout(() => isAiming(this.keeper?.el.dataset.pose) && this.keeper?.pointAt(this.target), 500);
  }

  /**
   * Phase 7: he rises from BEHIND the hero's photo card (owner: never cover the photo). He sits under the
   * content layer, so the opaque card hides whatever of him is below its top edge; he ends up peeking over it,
   * then flies off.
   */
  emergeFrom(photo: Element): void {
    const r = photo.getBoundingClientRect();
    const w = Math.round(Math.min(130, Math.max(80, r.width * 0.55)));
    this.host.classList.add('v-instant');
    this.host.dataset.emerge = '';
    photo.classList.add('v-portal');
    this.apply({ x: Math.round(r.left + r.width / 2 - w / 2), y: Math.round(r.top - w * ASPECT * 0.62), w, side: 'left' }, 'margin');
    this.keeper?.pose('idle');
    this.keeper?.setExpr('mischief');
    requestAnimationFrame(() => requestAnimationFrame(() => this.host.classList.remove('v-instant')));
    setTimeout(() => photo.classList.remove('v-portal'), 1500);
  }

  endEmerge(): void {
    delete this.host.dataset.emerge;
    this.keeper?.setExpr('idle');
  }

  /** Light mode: gone under the tomb's lid (hidden, can't be clicked). */
  seal(on: boolean): void {
    if (on) this.host.dataset.sealed = '';
    else delete this.host.dataset.sealed;
  }

  /* ---------- the bubble ---------- */

  /**
   * The bubble is anchored above his head and grows upward as the text types. If it would run under the
   * header (or off the bottom), slide it back onto the screen.
   */
  private keepOnScreen(): void {
    if (this.bubble.hidden) return;
    const top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 64) + 22;
    const b = this.bubble.style;
    const r = this.bubble.getBoundingClientRect();
    if (r.top < top) b.bottom = `${Math.max(8, Math.round(innerHeight - top - r.height))}px`;
    else if (r.bottom > innerHeight - 8) b.bottom = '8px';
  }

  private placeBubble(): void {
    const b = this.bubble.style;
    const s = this.spot;
    const vw = innerWidth;
    b.display = '';
    if (this.place === 'home') {
      // Phase 7: lines said at home (light mode's "too bright", "…is it safe?") sit above the tomb
      const t = tombSize(vw);
      const w = Math.round(Math.min(240, vw - 24));
      b.width = `${w}px`;
      b.left = `${Math.max(8, vw - t.right - w)}px`;
      b.bottom = `${t.h + Math.round(s.w * ASPECT * 0.55)}px`;
      this.bubble.dataset.side = 'right';
      return;
    }
    const l = this.lanes();
    const lane = this.place === 'edge' ? vw : s.side === 'left' ? l.left : l.right;
    const w = Math.round(Math.min(260, Math.max(140, lane - 14), vw - 24));
    b.width = `${w}px`;
    const left = this.place === 'edge' ? 10 : s.side === 'left' ? Math.max(8, Math.round(s.x + s.w / 2 - w / 2)) : Math.min(vw - w - 8, Math.round(s.x + s.w / 2 - w / 2));
    b.left = `${Math.max(8, left)}px`;
    // above his head; below it if he's near the top
    const headTop = this.place === 'edge' ? s.y - 12 : s.y + s.w * ASPECT * 0.04;
    b.bottom = `${Math.round(innerHeight - headTop + 8)}px`;
    this.bubble.dataset.side = this.place === 'edge' ? 'left' : s.side;
    this.keepOnScreen();
  }

  /* ---------- speaking ---------- */

  private face(e: Expr): void {
    this.keeper?.setExpr(e);
  }

  /** Stop whatever he's saying. */
  hush(): void {
    this.gen++;
    this.keeper?.talk(false);
    this.bubble.hidden = true;
    this.bubbleText.textContent = '';
  }

  /**
   * Say a beat into `into` (the lurk bubble by default, or a chat message), with its pose, expression,
   * eyes and the jaw moving per character. Resolves when it's typed (and held, if `hold`).
   */
  async say(beat: Beat, opts: { into?: HTMLElement; target?: Element | null; hold?: boolean; signal?: AbortSignal } = {}): Promise<void> {
    const signal = opts.signal;
    if (signal?.aborted) return; // a cancelled job mustn't start talking over the next one
    const my = ++this.gen;
    const k = this.keeper;
    const into = opts.into ?? this.bubbleText;
    if (beat.wait) {
      this.face('surprised');
      await sleep(this.reduced ? 0 : beat.wait, signal);
      if (my !== this.gen) return;
    }

    let pose: Pose = beat.pose ?? (opts.target ? aimPose(beat) : this.place === 'home' ? (k?.el.dataset.pose as Pose) ?? 'peek' : 'idle');
    // in the phone corner he's already "peeking" over the screen edge; to talk he stands up
    if (this.place === 'edge' && !opts.into && pose === 'peek') pose = 'idle';
    this.target = opts.target ?? null;
    if (k) {
      k.pointAt(this.target);
      if (k.el.dataset.pose !== pose) k.pose(pose);
    }
    this.face(beat.expr);
    if (beat.eyes && k) {
      k.eyes(beat.eyes);
      setTimeout(() => k.eyes('normal'), 700);
    }

    if (!opts.into) {
      this.rise(true);
      this.bubble.hidden = false;
      this.placeBubble();
    }
    this.onSpeak?.(beat.text);

    if (this.reduced) {
      into.textContent = beat.text;
    } else {
      k?.talk(true);
      try {
        for (let i = 1; i <= beat.text.length; i++) {
          if (my !== this.gen) return;
          into.textContent = beat.text.slice(0, i);
          k?.mouth(beat.text[i - 1]!);
          await sleep(16 + Math.random() * 14, signal);
        }
      } finally {
        if (my === this.gen) k?.talk(false);
      }
    }
    if (beat.then) this.face(beat.then);
    if (opts.hold) await sleep(holdFor(beat.text), signal);
  }

  /** Back to resting: bubble away, neutral face, idle (or peeking, at home). */
  rest(): void {
    this.hush();
    this.rise(false);
    const k = this.keeper;
    if (!k) return;
    k.pointAt(null);
    k.setExpr('idle');
    k.pose(this.place === 'margin' ? 'idle' : 'peek');
  }
}
