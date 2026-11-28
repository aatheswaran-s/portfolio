/**
 * What Vesper says while he lurks (DECISIONS §10, §12; copy + reactions owner approved 2026-11-27).
 * Pure data + pickers so they can be tested; the companion turns them into poses and bubbles.
 */
import type { Expr } from '../roasts';
import type { EyeState, Pose } from '../../components/keeper/keeper';

/** One thing he says, with how he looks while saying it. */
export interface Beat {
  text: string;
  expr: Expr;
  /** Expression to switch to once the line has finished typing (e.g. surprised → smirk). */
  then?: Expr;
  /** Default: `point` when there's a target, else `idle`. */
  pose?: Pose;
  eyes?: EyeState;
  /** A beat of silence before this line (ms), held with a `surprised` face: the pause before a punchline. */
  wait?: number;
}

/** A line aimed at something on the page. `at` is a CSS selector for the thing he points at. */
export interface Pointer extends Beat {
  at: string;
}

export type SectionKey =
  | 'hero'
  | 'achievements'
  | 'certs'
  | 'work'
  | 'thm'
  | 'skills'
  | 'experience'
  | 'education'
  | 'offduty'
  | 'facts'
  | 'contact';

export interface Section {
  /** The section element the observer watches. */
  el: string;
  /** Always said first, in this order. */
  fixed?: Pointer[];
  /** One of these is picked at random per visit. */
  pool: Pointer[];
}

const ACH = 'section[aria-labelledby="achievements-label"]';
const ach = (n: number) => `${ACH} .item:nth-child(${n})`;
const THM = '#tryhackme .stats li';
const OFF = 'section[aria-labelledby="offduty-label"] .item';

export const SECTIONS: Record<SectionKey, Section> = {
  hero: {
    el: 'section.hero',
    // Same for everyone: no gender guessing (DECISIONS §10).
    fixed: [{ text: "cute, isn't he? 😏", expr: 'smirk', at: 'section.hero .idcard' }],
    pool: [],
  },
  achievements: {
    el: ACH,
    fixed: [
      {
        text: "top 1% on tryhackme. worldwide. i've haunted less impressive people.",
        expr: 'surprised',
        then: 'smirk',
        at: ach(1),
      },
    ],
    pool: [
      { text: '7th place at shellsmash ctf. out of a whole room of hackers. respect.', expr: 'impressed', then: 'smirk', at: ach(4) },
      { text: '9.32. he studied. i haunted.', expr: 'smirk', at: ach(3) },
      { text: "an ieee paper. i've been around 600 years and nobody's ever cited me.", expr: 'surprised', at: ach(2) },
      { text: "most liked at defy 2025. people like him. i don't get it either.", expr: 'sus', at: ach(5) },
    ],
  },
  certs: {
    el: '#certifications',
    pool: [
      { text: 'security+. vendor-neutral. like me, i haunt everyone equally.', expr: 'impressed', then: 'smirk', at: '#certifications .cert:nth-child(1)' },
      {
        text: 'google cloud ace. he runs things in the cloud. i run things in the crypt.',
        expr: 'impressed',
        then: 'smirk',
        at: '#certifications .cert:nth-child(2)',
      },
      { text: 'eleven badges, all verified on credly. not vibes. receipts.', expr: 'impressed', then: 'smirk', at: '#certifications .strip' },
    ],
  },
  work: {
    el: '#work',
    pool: [
      { text: 'a whole SOC. in his house. he attacks himself for fun.', expr: 'nosy', then: 'laugh', at: '#work [data-case="vantage"]' },
      { text: 'a port scanner that explains itself. unlike most people.', expr: 'nosy', then: 'sus', at: '#work [data-case="argus"]' },
      { text: 'reviews that pay you. in tokens. i get paid in fear.', expr: 'nosy', then: 'angry', at: '#work [data-case="trustvox"]' },
    ],
  },
  thm: {
    el: '#tryhackme',
    pool: [
      { text: "295-day best streak. i haven't kept anything alive that long.", expr: 'surprised', at: `${THM}:nth-child(3)` },
      { text: 'diamond league. sounds fancy. it is.', expr: 'smirk', at: `${THM}:nth-child(2)` },
      { text: '37 badges. he collects them like i collect souls.', expr: 'smirk', at: `${THM}:nth-child(4)` },
    ],
  },
  skills: {
    el: '#skills',
    pool: [
      { text: 'offence, defence, cloud and code. four quadrants. he wanted all of them.', expr: 'mischief', then: 'smirk', at: '#skills .radar' },
      { text: "pick a quadrant. i'll pull a face. it's what i do now.", expr: 'smirk', at: '#skills [data-skills-tabs]' },
    ],
  },
  experience: {
    el: 'section[aria-labelledby="exp-label"]',
    pool: [
      {
        text: "six real vulns in a live app, each reported with a fix. that's the job.",
        expr: 'idle',
        at: 'section[aria-labelledby="exp-label"] .row:nth-child(1)',
      },
      {
        text: "he mentors juniors. patience of a saint. i'd have haunted them.",
        expr: 'laugh',
        at: 'section[aria-labelledby="exp-label"] .row:nth-child(2)',
      },
    ],
  },
  education: {
    el: 'section[aria-labelledby="edu-label"]',
    pool: [
      {
        text: '9.32 while doing all of this. sleep is optional, apparently.',
        expr: 'sus',
        pose: 'lean',
        at: 'section[aria-labelledby="edu-label"] .row',
      },
      { text: 'graduating 2027. hire early, avoid the rush.', expr: 'smirk', at: 'section[aria-labelledby="edu-label"] .row' },
    ],
  },
  offduty: {
    el: 'section[aria-labelledby="offduty-label"]',
    pool: [
      { text: 'a fast bowler. he aims at the stumps like he aims at open ports.', expr: 'sleepy', then: 'laugh', at: `${OFF}:nth-child(1)` },
      {
        text: 'divisions cricket fast bowler. batters fear him. so do misconfigured firewalls.',
        expr: 'sleepy',
        then: 'laugh',
        at: `${OFF}:nth-child(1)`,
      },
      { text: "a defender. on the pitch too. it's a whole personality.", expr: 'smirk', pose: 'block', at: `${OFF}:nth-child(2)` },
      // Phase 7, owner to approve
      { text: 'a cr7 fan. he does the siuuu after every closed ticket.', expr: 'laugh', at: `${OFF}:nth-child(2)` },
      { text: "plays guitar for fun. i'd play the organ, but… no organs.", expr: 'sleepy', then: 'laugh', at: `${OFF}:nth-child(3)` },
    ],
  },
  // Phase 7: the "did you know?" box
  facts: {
    el: '#did-you-know',
    pool: [
      { text: "my spare-time reading. i've had a lot of spare time.", expr: 'dreamy', then: 'smirk', at: '#did-you-know blockquote' },
      { text: "press 'another one'. i have opinions about all of these.", expr: 'mischief', at: '#did-you-know .more' },
    ],
  },
  // Phase 7 (owner): at the bottom he stops pointing at things; that's where the fun facts live (director.ts).
  // The section is still watched, so "read everything" still counts it.
  contact: {
    el: '#contact',
    pool: [],
  },
};

/** What he says when a chat answer takes someone to the contact section ("contact", "hire"…). */
export const CONTACT_GUIDE: Pointer = { text: "go on. say hi. i'll be watching the inbox.", expr: 'smirk', at: '#contact .email' };

/** What he says about a section this visit: the fixed lines, then one random pick from the pool. */
export function sectionBeats(key: SectionKey, random: () => number = Math.random): Pointer[] {
  const s = SECTIONS[key];
  const out = [...(s.fixed ?? [])];
  if (s.pool.length) out.push(s.pool[Math.floor(random() * s.pool.length)]!);
  return out;
}

export function arrivalBeat(name: string | null, returning: boolean): Beat {
  if (returning) {
    return {
      text: name ? `back again, ${name}. i kept your seat warm. well. cold.` : 'back again. i kept your seat warm. well. cold.',
      expr: 'laugh',
    };
  }
  return { text: name ? `welcome in, ${name}. i'll be around.` : "welcome in. i'll be around.", expr: 'smirk' };
}

export const RESUME_BEAT: Pointer = { text: 'one page. his whole story. go on, download it.', expr: 'surprised', at: '.site-header .resume' };
export const SCROLL_BEAT: Beat = { text: "still scrolling? impressed, aren't you.", expr: 'smirk', pose: 'lean' };
export const IDLE_BEAT: Beat = { text: 'still reading? good.', expr: 'sus', pose: 'lean' };

/** Excuses for leaving after the lurk time is up (one per visit). */
export const EXCUSES: readonly Beat[] = [
  { text: "my bones are hurting. i'm 600 years old.", expr: 'idle', pose: 'lean' },
  { text: 'union break. even the dead get one.', expr: 'smirk' },
  { text: "my lantern needs a refill. blue fire isn't cheap.", expr: 'sus' },
  { text: "someone just typed 'password123' somewhere. duty calls.", expr: 'angry', pose: 'block' },
];

export const TOGGLE_BEAT: Beat = {
  // Lurking comes back every visit (owner, 2026-11-27); the switch in the tomb turns it off for good.
  text: "if you miss me: i'm in the tomb, bottom-right. the ghost up top lets me out again.",
  expr: 'smirk',
};

export const GO_HOME_BEAT: Beat = { text: "i'll be back. i always am.", expr: 'smirk' };
export const FREED_BEAT: Beat = { text: 'free at last. miss me?', expr: 'laugh' };

export function pick<T>(list: readonly T[], random: () => number = Math.random): T {
  return list[Math.floor(random() * list.length)]!;
}

/* ---------- round 4 (owner: "the ideas are great, implement it") ---------- */

/** Poking him while he lurks. The fifth poke and he moves away (and it's a secret). */
export const POKES: readonly Beat[] = [
  { text: 'what.', expr: 'surprised' },
  { text: 'stop.', expr: 'sus' },
  { text: 'i have a scythe.', expr: 'angry' },
  { text: "i'm reporting you to the admin.", expr: 'angry' },
  { text: "that's it. i'm moving.", expr: 'angry', eyes: 'flash' },
];

/** Hovering a case row for a moment: he leans toward it. */
export const CASE_HOVER: Record<string, Beat> = {
  vantage: { text: 'go on. click it. i dare you.', expr: 'smirk', pose: 'lean' },
  argus: { text: "it won't scan you. probably.", expr: 'sus', pose: 'lean' },
  trustvox: { text: "the tokens aren't real. the code is.", expr: 'smirk', pose: 'lean' },
};

/** Picking a skills domain (Phase 6): his face for it and a line, once per domain per visit. */
export const SKILL_DOMAIN_BEATS: Record<'off' | 'def' | 'cloud' | 'fs', Pointer> = {
  off: { text: 'ah. the fun side.', expr: 'mischief', at: '#sk-panel-off h3' },
  def: { text: 'my side of the fence.', expr: 'vigilant', at: '#sk-panel-def h3' },
  cloud: { text: 'the cloud. he makes sure only the right people get in.', expr: 'dreamy', at: '#sk-panel-cloud h3' },
  fs: { text: 'he builds his own tools. respect.', expr: 'focused', at: '#sk-panel-fs h3' },
};

export const SELECT_BEAT: Beat = { text: 'copying? cite your sources.', expr: 'sus' };
export const FAST_SCROLL_BEAT: Beat = { text: "slow down. you'll miss the good part.", expr: 'surprised' };
export const READ_ALL_BEAT: Beat = { text: 'you read everything. suspicious. or interested.', expr: 'smirk' };
export const KONAMI_BEAT: Beat = { text: '↑↑↓↓←→←→ba. a person of culture. thirty extra lives.', expr: 'laugh' };

export type Season = 'halloween' | 'diwali' | 'december';

/** Diwali moves every year (lunar calendar). Lakshmi Puja dates; the season is ±2 days around it. */
const DIWALI: Record<number, [number, number]> = {
  2026: [10, 8],
  2027: [9, 29],
  2028: [9, 17],
  2029: [10, 5],
  2030: [9, 26],
};

export function seasonFor(d: Date): Season | null {
  const y = d.getFullYear();
  const day = (m: number, dd: number) => new Date(y, m, dd).getTime();
  const t = new Date(y, d.getMonth(), d.getDate()).getTime();
  const dw = DIWALI[y];
  if (dw) {
    const c = day(dw[0], dw[1]);
    if (Math.abs(t - c) <= 2 * 86_400_000) return 'diwali';
  }
  if (t >= day(9, 24) && t <= day(10, 1)) return 'halloween';
  if (t >= day(11, 18) || t <= day(0, 1)) return 'december';
  return null;
}

/** One extra arrival line for the hour (the browser's own clock) or the season. Season wins. */
export function moodBeat(hour: number, season: Season | null): Beat | null {
  if (season === 'halloween') return { text: 'my favourite time of year. everyone dresses like me.', expr: 'laugh' };
  if (season === 'diwali') return { text: 'happy diwali. even my lantern dressed up.', expr: 'smirk' };
  if (season === 'december') return { text: "it's cold in here. colder than usual. and i'm a skeleton.", expr: 'sus' };
  if (hour >= 0 && hour < 5) return { text: "can't sleep either? me neither. perks of being dead.", expr: 'sus' };
  if (hour >= 5 && hour < 7) return { text: "up early. the dead don't sleep either.", expr: 'smirk' };
  return null;
}
