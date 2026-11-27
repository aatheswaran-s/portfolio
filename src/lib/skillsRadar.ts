/**
 * Layout for the skills radar (Phase 6). Pure maths so it can be tested.
 *
 * Readability rules (owner flagged overlap in the first demo, docs/PHASE-6.md §3):
 * - each domain owns one quadrant;
 * - each of its three groups owns one ring band: the group with the most skills gets the outer (longest)
 *   ring, the smallest the inner one;
 * - a group's skills are spaced evenly across the quadrant, never placed at random;
 * - no text on the radar except the corner labels (names show in a caption on hover).
 */
import type { DomainKey, SkillDomain } from '../data/skills';

export const SIZE = 400;
export const C = SIZE / 2;
export const R = 176;
/** Ring radii the blips sit on, inner → outer. */
export const BANDS = [78, 123, 160] as const;
/** Ring lines drawn between the bands. */
export const RINGS = [56, 101, 145, R] as const;
/** Degrees kept clear at each quadrant edge so blips never sit on the axes. */
export const PAD = 12;

/** Quadrant start/end angles in degrees (SVG: 0 = right, clockwise). */
export const QUADRANT: Record<DomainKey, [number, number]> = {
  off: [180, 270], // top-left
  def: [270, 360], // top-right
  cloud: [0, 90], // bottom-right
  fs: [90, 180], // bottom-left
};

export interface Blip {
  id: string;
  domain: DomainKey;
  name: string;
  group: string;
  x: number;
  y: number;
}

const round = (n: number) => Math.round(n * 10) / 10;

export function point(deg: number, r: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [round(C + Math.cos(a) * r), round(C + Math.sin(a) * r)];
}

/** SVG path for a pie wedge from `a0` to `a1` degrees. */
export function wedge(a0: number, a1: number, r: number = R): string {
  const [x0, y0] = point(a0, r);
  const [x1, y1] = point(a1, r);
  return `M${C} ${C}L${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}Z`;
}

/** Which ring band each group gets: index into BANDS, smallest group innermost. Ties keep group order. */
export function bandOrder(sizes: readonly number[]): number[] {
  const byCount = sizes.map((n, i) => ({ n, i })).sort((a, b) => a.n - b.n || a.i - b.i);
  const band = new Array<number>(sizes.length);
  byCount.forEach(({ i }, rank) => (band[i] = rank));
  return band;
}

export function blipsFor(domain: SkillDomain): Blip[] {
  const [start] = QUADRANT[domain.key];
  const band = bandOrder(domain.groups.map((g) => g.skills.length));
  const span = 90 - PAD * 2;
  return domain.groups.flatMap((g, gi) => {
    const n = g.skills.length;
    const r = BANDS[band[gi]!]!;
    return g.skills.map((sk, si) => {
      const deg = start + PAD + (n === 1 ? span / 2 : (span * si) / (n - 1));
      const [x, y] = point(deg, r);
      return { id: `${domain.key}-${gi}-${si}`, domain: domain.key, name: sk.name, group: g.name, x, y };
    });
  });
}

/** Smallest gap (px, viewBox units) between any two blips of a domain. The tests keep this ≥ 14. */
export function minGap(blips: readonly Blip[]): number {
  let min = Infinity;
  for (let i = 0; i < blips.length; i++)
    for (let j = i + 1; j < blips.length; j++)
      min = Math.min(min, Math.hypot(blips[i]!.x - blips[j]!.x, blips[i]!.y - blips[j]!.y));
  return min;
}
