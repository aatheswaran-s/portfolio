/**
 * Turns probe results into what the reveal shows: a terminal command + output, dossier rows, and
 * (sometimes) a line for Vesper. Copy comes from DECISIONS §4 and §9. Roast the device or behaviour,
 * never the person. Every builder returns `null` when there's nothing true to say.
 */
import type { OSResult } from './probes/os';
import type { GpuResult } from './probes/gpu';
import type { PhoneResult } from './probes/phone';
import { formatDuration, type BatteryInfo } from './probes/battery';
import { formatMemory } from './probes/hardware';
import type { BrowserResult } from './probes/browser';
import { isHomeZone, timeMood, type LocalTime } from './probes/time';
import type { ReferrerResult } from './probes/referrer';
import type { Decision, NameTyping } from './probes/behaviour';
import { classifyVisit, type VisitSnapshot } from './probes/visits';

export type Expr =
  | 'idle'
  | 'sus'
  | 'smirk'
  | 'angry'
  | 'laugh'
  | 'surprised'
  // Phase 6 (docs/PHASE-6.md §4): skills domains + section reactions
  | 'mischief'
  | 'vigilant'
  | 'dreamy'
  | 'focused'
  | 'impressed'
  | 'nosy'
  | 'reading'
  | 'sleepy';

export interface Line {
  text: string;
  expr: Expr;
}

export interface Fact {
  id: string;
  cmd: string;
  /** Type this many characters, then "tab-complete" the rest instantly. */
  tabAt?: number;
  out: string[];
  rows: [label: string, value: string][];
  roast?: string;
  expr?: Expr;
  /** How juicy the roast is. Act 1 only voices the top two. */
  weight?: number;
}

const withRoast = (f: Fact, roast: string | null | undefined, expr: Expr = 'smirk', weight = 5): Fact =>
  roast ? { ...f, roast, expr, weight } : f;

/** "an RTX 4060", "a GTX 1650", "an Intel Arc A770", "a Radeon RX 7600". */
export function article(word: string): 'a' | 'an' {
  const first = word.split(/\s/)[0] ?? '';
  if (/^[A-Z]{2,}$/.test(first)) return /^[AEFHILMNORSX]/.test(first) ? 'an' : 'a';
  return /^[aeiou]/i.test(first) ? 'an' : 'a';
}

/* ---------- act 1: your machine ---------- */

const OS_ROASTS: Partial<Record<OSResult['kind'], [string, number]>> = {
  win11: ['windows 11. have you turned off copilot yet, or is it reading this too?', 5],
  win10: ['windows 10. support ended. you like living dangerously. so do i.', 6],
  macos: ["a mac. let me guess, you'll tell me about it.", 5],
  linux: ["linux. you've told at least three people this week.", 6],
  android: ['android. you like freedom.', 4],
  ios: ['an iphone. the walled garden let you out for a bit.', 4],
};

/**
 * Phone model (Phase 7). The brief's line for an old phone, a nod to the expensive ones, and a reminder that
 * the browser tells every site this. `now` is the visitor's own year.
 */
export function phoneFact(p: PhoneResult | null | undefined, year = new Date().getFullYear()): Fact | null {
  if (!p) return null;
  const base: Fact = { id: 'phone', cmd: 'getprop ro.product.model', out: [p.code], rows: [['Phone', p.name === p.code ? p.name : `${p.name} (${p.code})`]] };
  const name = p.name.toLowerCase();
  if (p.year !== null && year - p.year >= 4) return withRoast(base, `a ${name}. still rocking it? respect.`, 'impressed', 7);
  if (/ultra|fold|pro xl/i.test(p.name)) return withRoast(base, `a ${name}. that phone costs more than my funeral. and i had a nice one.`, 'surprised', 7);
  return withRoast(base, `a ${name}. your browser told me that. it tells every site.`, 'smirk', 6);
}

export function osFact(os: OSResult | null): Fact | null {
  if (!os) return null;
  const base: Fact = { id: 'os', cmd: 'uname -o', out: [os.label], rows: [['System', os.label]] };
  if (os.kind === 'windows') {
    return withRoast(base, os.versionHidden ? "windows. which one? your browser won't say. loyal." : null, 'sus', 5);
  }
  const r = OS_ROASTS[os.kind];
  return r ? withRoast(base, r[0], os.kind === 'macos' ? 'sus' : 'smirk', r[1]) : base;
}

export function gpuFact(gpu: GpuResult | null): Fact | null {
  if (!gpu) return null;
  const base: Fact = { id: 'gpu', cmd: 'lspci | grep -i vga', out: gpu.lines, rows: [['Graphics', gpu.label]] };
  switch (gpu.kind) {
    case 'discrete':
      return withRoast(base, `${article(gpu.label)} ${gpu.label}. all those cores, and you're using them to read my portfolio.`, 'smirk', 7);
    case 'hybrid':
      return withRoast(base, `two GPUs. the ${gpu.igpu ?? 'intel'} one is doing all the work right now. classic.`, 'laugh', 8);
    case 'apple':
      return withRoast(base, 'apple silicon. of course it is.', 'sus', 6);
    case 'intel':
    case 'amd-integrated':
      return withRoast(base, 'integrated graphics. office laptop. IT department says hi.', 'smirk', 6);
    case 'mobile':
      return withRoast(base, 'a phone GPU. reading on the go. respect.', 'idle', 4);
    case 'software':
      return withRoast(base, "your browser isn't even using your graphics card. hardware acceleration is off. i'm judging.", 'angry', 9);
    default:
      return base;
  }
}

export function batteryLabel(b: BatteryInfo): string {
  const parts = [`${b.level}%`, b.charging ? 'charging' : 'on battery'];
  if (b.fullIn) parts.push(`full in ${formatDuration(b.fullIn)}`);
  if (b.left) parts.push(`${formatDuration(b.left)} left`);
  return parts.join(' · ');
}

export function batteryFact(b: BatteryInfo | null): Fact | null {
  if (!b) return null;
  const cmd = 'cat /sys/class/power_supply/BAT0/capacity';
  const base: Fact = { id: 'battery', cmd, tabAt: 'cat /sys/class/po'.length, out: [String(b.level)], rows: [['Battery', batteryLabel(b)]] };
  const p = b.level;
  if (!b.charging && p <= 10) return withRoast(base, `${p}%. and you chose to spend it here. bold.`, 'surprised', 10);
  if (!b.charging && p <= 25) return withRoast(base, `${p}% and not charging. don't you ever charge it?`, 'sus', 9);
  if (b.left) return withRoast(base, `${p}%, about ${formatDuration(b.left)} left. spend it wisely. hire me.`, 'smirk', 6);
  if (b.charging) return withRoast(base, 'charging. settling in. good.', 'idle', 3);
  if (p >= 80) return withRoast(base, "fully charged. someone's organised.", 'idle', 3);
  return base;
}

export function threadsFact(n: number | null): Fact | null {
  if (!n) return null;
  const base: Fact = { id: 'cpu', cmd: 'nproc', out: [String(n)], rows: [['CPU threads', String(n)]] };
  return withRoast(base, n >= 16 ? `${n} threads. all of them, reading about me.` : null, 'smirk', 4);
}

const BROWSER_ROASTS: Record<BrowserResult['kind'], [string, number] | null> = {
  chrome: ['google already knew all of this, by the way.', 3],
  safari: ['apple already knew all of this.', 3],
  edge: ['edge. bold choice. microsoft thanks you personally.', 5],
  brave: ["brave. privacy nerd. we'd get along.", 5],
  firefox: ['firefox. a person of culture.', 4],
  opera: ["opera. didn't know people still—never mind.", 6],
  samsung: null,
};

export function browserFact(b: BrowserResult | null): Fact | null {
  if (!b) return null;
  const base: Fact = { id: 'browser', cmd: 'echo $BROWSER', out: [b.id], rows: [['Browser', b.label]] };
  const r = BROWSER_ROASTS[b.kind];
  return r ? withRoast(base, r[0], b.kind === 'opera' ? 'surprised' : 'smirk', r[1]) : base;
}

export function timeFact(t: LocalTime | null): Fact | null {
  if (!t) return null;
  const rows: Fact['rows'] = [['Local time', `${t.clock}, ${t.weekdayName}`]];
  if (t.timeZone && !isHomeZone(t.timeZone)) rows.push(['Time zone', t.timeZone]);
  const base: Fact = { id: 'time', cmd: 'date', out: [t.dateLine], rows };
  switch (timeMood(t)) {
    case 'late-night':
      return withRoast(base, `${t.clock}. can't sleep either?`, 'sus', 8);
    case 'early':
      return withRoast(base, `${t.clock}. early bird or never slept?`, 'sus', 7);
    case 'friday-night':
      return withRoast(base, "friday night and you're here. respect.", 'smirk', 7);
    case 'weekend':
      return withRoast(base, 'job hunting on a weekend? dedicated.', 'smirk', 6);
    case 'elsewhere':
      return withRoast(base, `it's ${t.clock} where you are. hello from chennai.`, 'idle', 5);
    default:
      return base;
  }
}

export interface Machine {
  os: OSResult | null;
  /** Phase 7: Android phone model, only when known (src/lib/probes/phone.ts). */
  phone?: PhoneResult | null;
  gpu: GpuResult | null;
  battery: BatteryInfo | null;
  threads: number | null;
  memory: number | null;
  browser: BrowserResult | null;
  time: LocalTime | null;
}

/**
 * Act 1 in one go: a `neofetch`-style block with the whole config, then Vesper voices only the juiciest
 * one or two facts (DECISIONS §9).
 */
export function machineFact(m: Machine, user: string): { fact: Fact; lines: Line[] } | null {
  const facts = [osFact(m.os), phoneFact(m.phone), gpuFact(m.gpu), threadsFact(m.threads), batteryFact(m.battery), browserFact(m.browser), timeFact(m.time)];
  const out: string[] = [];
  const rows: Fact['rows'] = [];
  const add = (key: string, value: string | null | undefined) => {
    if (value) out.push(`${(key + ':').padEnd(10)}${value}`);
  };
  add('OS', m.os?.label);
  add('Device', m.phone?.name);
  add('GPU', m.gpu?.label);
  add('CPU', m.threads ? `${m.threads} threads` : null);
  add('Memory', m.memory ? formatMemory(m.memory) : null);
  add('Battery', m.battery ? batteryLabel(m.battery) : null);
  add('Browser', m.browser?.label);
  add('Time', m.time ? `${m.time.clock}, ${m.time.weekdayName}` : null);
  if (!out.length) return null;

  const title = `${user}@your-machine`;
  for (const f of facts) if (f) rows.push(...f.rows);
  if (m.memory) rows.splice(Math.min(rows.length, 3), 0, ['Memory', formatMemory(m.memory)]);

  const lines = facts
    .filter((f): f is Fact => !!f?.roast)
    .sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0))
    .slice(0, 2)
    .map((f) => ({ text: f.roast!, expr: f.expr ?? 'smirk' }));

  return {
    fact: { id: 'machine', cmd: 'neofetch --off', out: [title, '-'.repeat(title.length), ...out], rows },
    lines,
  };
}

/* ---------- act 2: how you behaved ---------- */

export function referrerFact(r: ReferrerResult | null): Fact | null {
  if (!r) return null;
  const cmd = 'grep Referer /var/log/nginx/access.log | tail -1';
  const base: Fact = { id: 'referrer', cmd, tabAt: 'grep Referer /var/log/ng'.length, out: [`Referer: "${r.url}"`], rows: [['Came from', r.host]] };
  const roast = {
    linkedin: 'you came from linkedin. so the post worked.',
    google: 'you googled him. flattering.',
    github: "you've seen the code and you're still here?",
    x: 'from x. brave of you to leave.',
    other: `from ${r.host}. noted.`,
  }[r.source];
  return withRoast(base, roast, r.source === 'github' ? 'surprised' : 'smirk');
}

/** Only the interesting extremes; a normal decision time is not worth a line. */
export function decisionFact(d: Decision | null): Fact | null {
  if (!d || d.band === 'normal') return null;
  const total = d.ms / 1000;
  const m = Math.floor(total / 60);
  const s = (total - m * 60).toFixed(3);
  const shown = total.toFixed(1);
  const base: Fact = { id: 'decision', cmd: 'time ./choose', out: [`real    ${m}m${s}s`], rows: [['Decision time', `${shown}s`]] };
  if (d.band === 'slow') return withRoast(base, `${shown}s to pick between two buttons. i timed it.`, 'sus');
  return withRoast(base, `${shown}s. didn't even read the options.`, 'surprised');
}

export function hesitationFact(h: { seconds: string } | null): Fact | null {
  if (!h) return null;
  return {
    id: 'hesitation',
    cmd: 'grep recruiter ~/.cursor_log',
    out: [`hover  [2] I'm a recruiter  ${h.seconds}s`],
    rows: [['Hesitated', `${h.seconds}s on "recruiter"`]],
    roast: `you hovered over 'recruiter' for ${h.seconds}s. tempted. i saw.`,
    expr: 'sus',
  };
}

/**
 * How the name was typed: pasted, autofilled, backspaces, a long stare. Phase 7 (owner): typing speed is no
 * longer shown or roasted ("so what"), so a name typed normally gets no line at all.
 */
export function nameTypingFact(t: NameTyping | null, name: string): Fact | null {
  if (!t) return null;

  const bits: string[] = [];
  if (t.kind === 'paste') bits.push('pasted');
  if (t.kind === 'autofill') bits.push('autofilled');
  if (t.kind === 'backspaces') bits.push(`${t.n} backspace${t.n === 1 ? '' : 's'}`);
  if (t.kind === 'stare') bits.push(`after a ${t.seconds}s stare`);

  const out = [`    1  export NAME=${name}`];
  const base: Fact = { id: 'name-typing', cmd: 'history | tail -1', out, rows: [['Name typed', bits.join(' · ')]] };

  switch (t.kind) {
    case 'paste':
      return withRoast(base, "pasted it. couldn't even type it.", 'laugh');
    case 'autofill':
      return withRoast(base, 'your browser typed it for you. it knows you better than i do.', 'sus');
    case 'backspaces':
      return withRoast(base, `${t.n} backspace${t.n === 1 ? '' : 's'}. you misspelled your own name.`, 'laugh');
    case 'stare':
      return withRoast(base, `stared at the prompt for ${t.seconds}s first. trust issues?`, 'sus');
  }
  return base;
}

export function tabAwayFact(times: number): Fact | null {
  if (times < 1) return null;
  return {
    id: 'tab',
    cmd: 'jobs',
    out: Array.from({ length: Math.min(times, 3) }, (_, i) => `[${i + 1}]${i === Math.min(times, 3) - 1 ? '+' : '-'}  Stopped                 ./intro.sh`),
    rows: [['Left the tab', times === 1 ? 'once' : `${times} times`]],
    roast: times === 1 ? 'you left mid-intro. i waited. i always wait.' : `you left ${times} times. i counted. i always count.`,
    expr: 'angry',
  };
}

/** First visits aren't news; only returning visitors get a line. */
export function visitFact(v: VisitSnapshot | null, name: string): Fact | null {
  const kind = classifyVisit(v);
  if (!v || !kind || kind.kind === 'first') return null;
  const base: Fact = {
    id: 'visit',
    cmd: `last ${name}`,
    out: [`${name}    pts/0    visit ${v.count}`],
    rows: [['Visit', `#${v.count}`]],
  };
  switch (kind.kind) {
    case 'regular':
      return withRoast(base, 'at this point just hire me.', 'laugh');
    case 'same-day':
      return withRoast(base, 'back already? clingy.', 'smirk');
    case 'days-later':
      return withRoast(base, `last here ${kind.days} day${kind.days === 1 ? '' : 's'} ago. missed me?`, 'smirk');
    default:
      return withRoast(base, 'back again.', 'smirk');
  }
}

export function gpcFact(on: boolean): Fact | null {
  if (!on) return null;
  return {
    id: 'gpc',
    cmd: 'echo $GPC',
    out: ['1'],
    rows: [['Privacy signal', 'GPC on']],
    roast: "global privacy control is on. respected. i'm not selling anything anyway.",
    expr: 'idle',
  };
}

export function webdriverFact(on: boolean): Fact | null {
  if (!on) return null;
  return {
    id: 'webdriver',
    cmd: 'echo $WEBDRIVER',
    out: ['true'],
    rows: [['Automation', 'webdriver']],
    roast: 'a bot. hello, crawler. index me well.',
    expr: 'surprised',
  };
}

/** What Vesper says the moment someone comes back to the tab mid-intro. */
export function tabBackLine(times: number): Line {
  if (times <= 1) return { text: 'you skipped me? mid-sentence? disrespectful.', expr: 'angry' };
  if (times === 2) return { text: "again? i'm keeping count.", expr: 'angry' };
  return { text: `${times} times now. it's going in your file.`, expr: 'sus' };
}

/* ---------- alerts ---------- */

const pad = (n: number) => String(n).padStart(2, '0');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface AlertSpec {
  rule: number;
  level: number;
  description: string;
  groups: string;
  extra: string[];
}

/** Wazuh-style alert block. */
export function wazuhAlert(a: AlertSpec, now: Date): string[] {
  const id = `${Math.floor(now.getTime() / 1000)}.${pad(now.getMilliseconds() % 100)}`;
  const stamp = `${now.getFullYear()} ${MONTHS[now.getMonth()]} ${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  return [
    `** Alert ${id}: - ${a.groups}`,
    `${stamp} aatheswaran->browser`,
    `Rule: ${a.rule} (level ${a.level}) -> '${a.description}'`,
    ...a.extra,
  ];
}

export function visitorAlert(isBot: boolean, facts: number, now: Date): string[] {
  return wazuhAlert(
    {
      rule: 100420,
      level: 3,
      description: isBot ? 'Automated visitor detected' : 'Curious human detected',
      groups: 'local,visitor,recon,',
      extra: ['mitre: T1592 (Gather Victim Host Information)', `facts observed: ${facts}. data sent anywhere: 0.`],
    },
    now,
  );
}

export function injectionAlert(now: Date): string[] {
  return wazuhAlert(
    {
      rule: 31106,
      level: 6,
      description: 'Injection attempt in NAME',
      groups: 'local,web,attack,',
      extra: ['result: blocked. CSP says no.'],
    },
    now,
  );
}

