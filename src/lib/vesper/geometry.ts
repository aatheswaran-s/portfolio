/**
 * Where Vesper can be while he lurks (DECISIONS §10): in the empty margins beside the content column on
 * wide screens, peeking up from the bottom-left screen edge when there's no margin to speak of.
 * Pure numbers in, numbers out, so it's testable without a browser.
 */

/** Vesper's SVG is 220 × 284 viewBox units. */
export const ASPECT = 284 / 220;
/** The edge he peeks over / hides behind, as a fraction of his height (viewBox y 176 of -12…272). */
export const EDGE = (176 + 12) / 284;
/** His right shoulder (where the pointing arm turns), as a fraction of his height. */
export const SHOULDER_Y = (122 + 12) / 284;

/** A margin narrower than this isn't a lane: he'd end up over the text. */
export const MIN_LANE = 100;

export type Side = 'left' | 'right';

export interface Lanes {
  left: number;
  right: number;
}

/** Empty space either side of the content column (`colLeft` / `colRight` are the text edges). */
export function lanes(vw: number, colLeft: number, colRight: number): Lanes {
  return { left: Math.max(0, Math.round(colLeft)), right: Math.max(0, Math.round(vw - colRight)) };
}

export function hasLane(l: Lanes): boolean {
  return Math.max(l.left, l.right) >= MIN_LANE;
}

/** Which margin to use for a target at `targetX`: the nearer usable one, else the wider. */
export function sideFor(l: Lanes, targetX: number | null, vw: number): Side {
  const okL = l.left >= MIN_LANE;
  const okR = l.right >= MIN_LANE;
  if (okL && okR) {
    if (targetX === null) return l.left >= l.right ? 'left' : 'right';
    return targetX < vw / 2 ? 'left' : 'right';
  }
  return okR && !okL ? 'right' : 'left';
}

export function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

/** His width in a margin lane: leaves a little air on both sides, never huge. */
export function laneWidth(lane: number): number {
  return Math.round(clamp(lane - 20, 64, 116));
}

export interface Spot {
  x: number;
  y: number;
  w: number;
  side: Side;
}

/**
 * Where to stand in the lane so the pointing arm (at shoulder height) lines up with `targetY`, kept
 * on screen with room for the bubble above and the tomb below.
 */
export function laneSpot(l: Lanes, side: Side, vw: number, vh: number, targetY: number | null, rand = 0.5): Spot {
  const lane = side === 'left' ? l.left : l.right;
  const w = laneWidth(lane);
  const h = w * ASPECT;
  const x = side === 'left' ? Math.round((lane - w) / 2) : Math.round(vw - lane + (lane - w) / 2);
  const top = Math.min(150, vh * 0.25);
  const bottom = Math.max(top, vh - h - 110);
  const want = targetY === null ? top + (bottom - top) * rand : targetY - h * SHOULDER_Y;
  return { x, y: Math.round(clamp(want, top, bottom)), w, side };
}

/** How much of him shows above the screen edge: just the head when peeking, down to the waist when talking. */
export const EDGE_RAISED = 0.8;

/** Phones / narrow windows: head over the bottom-left edge of the screen (raised while he talks). */
export function edgeSpot(vw: number, vh: number, raised = false): Spot {
  const w = Math.round(clamp(vw * 0.2, 64, 92));
  return { x: 4, y: Math.round(vh - w * ASPECT * (raised ? EDGE_RAISED : EDGE)), w, side: 'left' };
}

/* ---------- wandering flight (owner, Phase 4: "go randomly, not in a straight line or zig zag") ---------- */

export interface Point {
  x: number;
  y: number;
}

export interface Frame extends Point {
  /** Lean into the direction of travel, degrees. */
  rot: number;
}

export interface Bounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/** Catmull–Rom through p1→p2 (p0, p3 are the neighbours), t in 0…1. */
function cr(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const t2 = t * t;
  const t3 = t2 * t;
  const f = (a: number, b: number, c: number, d: number) =>
    0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return { x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) };
}

/**
 * A meandering path from `a` to `b`: one to three random waypoints off the straight line, a smooth spline
 * through them, a slow ghostly wobble on top, and a lean into the direction of travel. Every point stays
 * inside `box`. Deterministic for a given `random`, so it's testable.
 */
export function flightPath(
  a: Point,
  b: Point,
  box: Bounds,
  random: () => number = Math.random,
  /** 1 = full meander (idle wandering); lower = more purposeful (on his way to point at something). */
  wander = 1,
  frames = 40,
): { frames: Frame[]; ms: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const keep = (p: Point): Point => ({ x: clamp(p.x, box.minX, box.maxX), y: clamp(p.y, box.minY, box.maxY) });
  if (dist < 2) return { frames: [{ ...a, rot: 0 }, { ...b, rot: 0 }], ms: 300 };

  // unit vectors along and across the straight line
  const ux = dx / dist;
  const uy = dy / dist;
  const px = -uy;
  const py = ux;

  const n = wander < 0.6 ? 1 : dist > 420 ? 2 + Math.round(random()) : dist > 140 ? 1 + Math.round(random()) : 1;
  const sway = Math.min(260, 50 + dist * 0.45) * wander;
  const pts: Point[] = [a];
  for (let i = 1; i <= n; i++) {
    const along = (i / (n + 1) + (random() - 0.5) * (0.5 / (n + 1))) * dist;
    const across = (random() * 2 - 1) * sway;
    pts.push(keep({ x: a.x + ux * along + px * across, y: a.y + uy * along + py * across }));
  }
  pts.push(b);

  // sample the spline evenly per segment
  const raw: Point[] = [];
  const segs = pts.length - 1;
  const per = Math.max(4, Math.round(frames / segs));
  for (let s = 0; s < segs; s++) {
    const p0 = pts[Math.max(0, s - 1)]!;
    const p1 = pts[s]!;
    const p2 = pts[s + 1]!;
    const p3 = pts[Math.min(pts.length - 1, s + 2)]!;
    for (let j = 0; j < per; j++) raw.push(cr(p0, p1, p2, p3, j / per));
  }
  raw.push(b);

  // ghostly wobble across the path (zero at both ends), then lean into the motion
  const amp = Math.min(14, 4 + dist * 0.02);
  const waves = 1 + Math.round(random() * 2);
  const phase = random() * Math.PI;
  const last = raw.length - 1;
  const out: Frame[] = raw.map((p, i) => {
    const t = i / last;
    const w = Math.sin(t * Math.PI) * Math.sin(phase + t * Math.PI * 2 * waves) * amp;
    return { ...keep({ x: p.x + px * w, y: p.y + py * w }), rot: 0 };
  });
  out[0] = { ...a, rot: 0 };
  out[last] = { ...b, rot: 0 };
  for (let i = 1; i < last; i++) {
    const vx = out[i + 1]!.x - out[i - 1]!.x;
    // lean into the travel, most in mid-flight and upright at take-off and landing (he's not sliding, he's flying)
    const bell = Math.pow(Math.sin((i / last) * Math.PI), 0.6);
    out[i]!.rot = Math.round(clamp(vx * 0.6, -15, 15) * bell * 10) / 10;
  }

  let len = 0;
  for (let i = 1; i <= last; i++) len += Math.hypot(out[i]!.x - out[i - 1]!.x, out[i]!.y - out[i - 1]!.y);
  const ms = wander < 0.6 ? clamp(600 + len * 1.1, 900, 2200) : clamp(900 + len * 1.5, 1300, 3800);
  return { frames: out, ms: Math.round(ms) };
}
