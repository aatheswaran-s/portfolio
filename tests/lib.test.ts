import { afterEach, describe, expect, it, vi } from 'vitest';
import { firstName } from '../src/lib/firstName';
import { createStore, KEYS, type KV } from '../src/lib/storage';
import { Sequencer, isAborted } from '../src/lib/sequencer';
import {
  article,
  batteryFact,
  browserFact,
  decisionFact,
  gpuFact,
  machineFact,
  nameTypingFact,
  osFact,
  tabAwayFact,
  tabBackLine,
  threadsFact,
  timeFact,
  visitFact,
  visitorAlert,
} from '../src/lib/roasts';
import { lastSeenLabel, returningGreeting } from '../src/lib/greeting';

describe('firstName (brief §5.3 examples)', () => {
  it.each([
    ['S. Aatheswaran', 'Aatheswaran'],
    ['ganesh kumar r', 'Ganesh'],
    ['R K Priya', 'Priya'],
    ['<script>', ''],
    ['<script>alert(1)</script>', 'Alert'],
    ['<img src=x onerror=alert(1)>', ''],
    ['<>', ''],
    ['  ', ''],
    ['al', 'Al'],
    ['JOSÉ', 'José'],
  ])('%s → %s', (raw, out) => expect(firstName(raw)).toBe(out));
});

function memKV(): KV & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
}

describe('storage', () => {
  it('counts a visit once per session', () => {
    const local = memKV();
    const s1 = createStore(local, memKV());
    expect(s1.recordVisit(1000).count).toBe(1);
    const session = memKV();
    const s2 = createStore(local, session);
    const snap = s2.recordVisit(5000);
    expect(snap).toEqual({ count: 2, prevAt: 1000, now: 5000 });
    expect(s2.recordVisit(6000).count).toBe(2); // reload in the same tab
  });

  it('never counts the owner', () => {
    const local = memKV();
    local.setItem(KEYS.owner, '1');
    local.setItem(KEYS.visits, '3');
    const snap = createStore(local, memKV()).recordVisit(1000);
    expect(snap.count).toBe(3);
    expect(local.getItem(KEYS.visits)).toBe('3');
  });

  it('re-cleans a tampered name', () => {
    const local = memKV();
    local.setItem(KEYS.name, '<img src=x onerror=alert(1)>');
    expect(createStore(local).name()).toBeNull();
    local.setItem(KEYS.name, 'priya<b>');
    expect(createStore(local).name()).toBe('Priya');
  });

  it('works with storage blocked', () => {
    const s = createStore(null, null);
    expect(s.seen()).toBe(false);
    s.markSeen();
    expect(s.recordVisit(1).count).toBe(1);
    const throwing: KV = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); }, removeItem: () => {} };
    expect(createStore(throwing, throwing).seen()).toBe(false);
  });
});

describe('Sequencer', () => {
  afterEach(() => vi.useRealTimers());

  it('types character by character, with tab completion', async () => {
    vi.useFakeTimers();
    const seq = new Sequencer({ random: () => 0 });
    const el = { textContent: '' as string | null };
    const p = seq.type(el, 'cat /sys/class/power_supply', { min: 10, max: 10, tabAt: 7 });
    await vi.advanceTimersByTimeAsync(10 * 3);
    expect(el.textContent).toBe('cat ');
    await vi.advanceTimersByTimeAsync(10 * 4 + 140);
    await p;
    expect(el.textContent).toBe('cat /sys/class/power_supply');
  });

  it('types instantly under reduced motion', async () => {
    const seq = new Sequencer({ reduced: true });
    const el = { textContent: '' as string | null };
    await seq.type(el, 'hello');
    expect(el.textContent).toBe('hello');
  });

  it('fast-forward divides waits by 4', async () => {
    vi.useFakeTimers();
    const seq = new Sequencer();
    seq.fastForward();
    let done = false;
    seq.wait(400).then(() => (done = true));
    await vi.advanceTimersByTimeAsync(100);
    expect(done).toBe(true);
  });

  it('leaves a line up longer the longer it is, capped (Phase 8: readable pace)', () => {
    const seq = new Sequencer();
    const short = seq.readTime('oh. a recruiter.');
    const long = seq.readTime("i'll behave. promise. there's a 20-second version of my little game.");
    expect(short).toBeGreaterThanOrEqual(1000);
    expect(long).toBeGreaterThan(short);
    expect(seq.readTime('x'.repeat(500))).toBe(3500);
  });

  it('counts the visitor acting', () => {
    const seq = new Sequencer();
    seq.userActed();
    seq.userActed();
    expect(seq.acts).toBe(2);
  });

  it('abort rejects pending waits', async () => {
    vi.useFakeTimers();
    const seq = new Sequencer();
    const p = seq.wait(10_000);
    seq.abort();
    await expect(p).rejects.toSatisfy(isAborted);
    await expect(seq.wait(1)).rejects.toSatisfy(isAborted);
  });
});

describe('roasts', () => {
  it('picks a/an for acronyms and words', () => {
    expect(article('RTX 4060')).toBe('an');
    expect(article('GTX 1650')).toBe('a');
    expect(article('Intel Arc A770')).toBe('an');
    expect(article('Radeon RX 6700')).toBe('a');
  });

  it('Windows on Firefox/Safari gets the "which one" line, never a version', () => {
    const f = osFact({ kind: 'windows', label: 'Windows', versionHidden: true });
    expect(f?.out).toEqual(['Windows']);
    expect(f?.roast).toContain('which one');
    expect(osFact({ kind: 'windows', label: 'Windows' })?.roast).toBeUndefined();
    expect(osFact({ kind: 'win11', label: 'Windows 11' })?.roast).toContain('copilot');
    expect(osFact(null)).toBeNull();
  });

  it('GPU lines per kind', () => {
    expect(gpuFact({ kind: 'discrete', label: 'RTX 4060', lines: [] })?.roast).toBe(
      "an RTX 4060. all those cores, and you're using them to read my portfolio.",
    );
    expect(gpuFact({ kind: 'hybrid', label: 'x', lines: [], igpu: 'intel' })?.roast).toContain('the intel one');
    expect(gpuFact({ kind: 'software', label: 'software rendering', lines: [] })?.roast).toContain('hardware acceleration is off');
    expect(gpuFact({ kind: 'vendor-only', label: 'NVIDIA', lines: [] })?.roast).toBeUndefined();
  });

  it('battery roast priorities', () => {
    const b = (level: number, charging: boolean, left: number | null = null) => batteryFact({ level, charging, fullIn: null, left });
    expect(b(8, false)?.roast).toBe('8%. and you chose to spend it here. bold.');
    expect(b(20, false)?.roast).toContain("don't you ever charge it");
    expect(b(50, false, 7800)?.roast).toBe('50%, about 2h 10m left. spend it wisely. hire me.');
    expect(b(50, true)?.roast).toBe('charging. settling in. good.');
    expect(b(90, false)?.roast).toContain('organised');
    expect(b(50, false)?.roast).toBeUndefined();
    expect(batteryFact({ level: 68, charging: true, fullIn: 2400, left: null })?.rows[0]).toEqual(['Battery', '68% · charging · full in 40m']);
  });

  it('threads, browser', () => {
    expect(threadsFact(16)?.roast).toContain('16 threads');
    expect(threadsFact(8)?.roast).toBeUndefined();
    expect(browserFact({ kind: 'samsung', id: 'samsung-internet', label: 'Samsung Internet' })?.roast).toBeUndefined();
    expect(browserFact({ kind: 'brave', id: 'brave', label: 'Brave' })?.roast).toContain('privacy nerd');
  });

  it('time adds a time-zone row only away from Chennai', () => {
    const t = { hour: 14, minute: 0, weekday: 2, weekdayName: 'Tuesday', clock: '2:00 pm', dateLine: 'x' };
    expect(timeFact({ ...t, timeZone: 'Asia/Kolkata' })?.rows).toHaveLength(1);
    const away = timeFact({ ...t, timeZone: 'Europe/London' });
    expect(away?.rows[1]).toEqual(['Time zone', 'Europe/London']);
    expect(away?.roast).toBe("it's 2:00 pm where you are. hello from chennai.");
  });

  it('decision time: only the extremes, formatted like `time`', () => {
    expect(decisionFact({ ms: 3412, seconds: '3.412', band: 'normal' })).toBeNull();
    expect(decisionFact({ ms: 72_500, seconds: '72.500', band: 'slow' })?.out).toEqual(['real    1m12.500s']);
  });

  it('visits: first visit is not news', () => {
    expect(visitFact({ count: 1, prevAt: null, now: 1 }, 'priya')).toBeNull();
    expect(visitFact({ count: 9, prevAt: 1, now: 2 }, 'priya')?.roast).toBe('at this point just hire me.');
  });

  it('machine: one neofetch block, Vesper voices only the two juiciest lines', () => {
    const m = machineFact(
      {
        os: { kind: 'win11', label: 'Windows 11' },
        gpu: { kind: 'software', label: 'software rendering', lines: [] },
        battery: { level: 8, charging: false, fullIn: null, left: null },
        threads: 16,
        memory: 16,
        browser: { kind: 'edge', id: 'edge', label: 'Edge' },
        time: null,
      },
      'sam',
    );
    expect(m?.fact.cmd).toBe('neofetch --off');
    expect(m?.fact.out[0]).toBe('sam@your-machine');
    expect(m?.fact.out).toContain('Memory:   at least 16 GB');
    expect(m?.fact.rows.map(([l]) => l)).toEqual(['System', 'Graphics', 'CPU threads', 'Memory', 'Battery', 'Browser']);
    expect(m?.lines.map((l) => l.text)).toEqual([
      '8%. and you chose to spend it here. bold.',
      "your browser isn't even using your graphics card. hardware acceleration is off. i'm judging.",
    ]);
  });

  it('machine: nothing known → null', () => {
    expect(machineFact({ os: null, gpu: null, battery: null, threads: null, memory: null, browser: null, time: null }, 'x')).toBeNull();
  });

  it('name typing: paste / autofill / backspaces / stare only, never speed (Phase 7)', () => {
    expect(nameTypingFact(null, 'priya')).toBeNull();
    const pasted = nameTypingFact({ kind: 'paste' }, 'priya');
    expect(pasted?.rows[0]).toEqual(['Name typed', 'pasted']);
    const fixes = nameTypingFact({ kind: 'backspaces', n: 2 }, 'priya');
    expect(fixes?.rows[0]![1]).toBe('2 backspaces');
    expect(fixes?.roast).toContain('misspelled');
    expect(fixes?.out.join(' ')).not.toMatch(/wpm|real/);
  });

  it('tab-away: logged in act 2, called out live with escalating lines', () => {
    expect(tabAwayFact(0)).toBeNull();
    expect(tabAwayFact(1)?.rows[0]).toEqual(['Left the tab', 'once']);
    expect(tabAwayFact(3)?.roast).toContain('3 times');
    expect(tabBackLine(1).text).toBe('you skipped me? mid-sentence? disrespectful.');
    expect(tabBackLine(2).text).toContain('keeping count');
    expect(tabBackLine(5).text).toContain('5 times');
  });

  it('the alert names bots honestly', () => {
    const now = new Date(2026, 10, 26, 23, 14, 5);
    expect(visitorAlert(false, 9, now).join('\n')).toContain("'Curious human detected'");
    expect(visitorAlert(true, 9, now).join('\n')).toContain("'Automated visitor detected'");
    expect(visitorAlert(false, 9, now)[2]).toBe("Rule: 100420 (level 3) -> 'Curious human detected'");
  });

});

describe('greeting', () => {
  const now = new Date(2026, 10, 26, 15, 0).getTime(); // Thu 26 Nov, 3 pm

  it('labels the last visit by how long ago it was', () => {
    expect(lastSeenLabel(new Date(2026, 10, 26, 9, 5).getTime(), now)).toBe('earlier today, 9:05 am');
    expect(lastSeenLabel(new Date(2026, 10, 25, 23, 40).getTime(), now)).toBe('yesterday, 11:40 pm');
    expect(lastSeenLabel(new Date(2026, 10, 24, 23, 40).getTime(), now)).toBe('Tuesday, 11:40 pm');
    expect(lastSeenLabel(new Date(2026, 10, 2, 9, 5).getTime(), now)).toBe('2 Nov, 9:05 am');
    expect(lastSeenLabel(now + 1000, now)).toBeNull();
  });

  it('builds the returning greeting', () => {
    const prev = new Date(2026, 10, 25, 23, 40).getTime();
    expect(returningGreeting('Sam', { count: 2, prevAt: prev, now })).toBe('welcome back, Sam. last here yesterday, 11:40 pm.');
    expect(returningGreeting(null, { count: 3, prevAt: prev, now })).toBe('welcome back. last here yesterday, 11:40 pm.');
    expect(returningGreeting('Sam', { count: 1, prevAt: null, now })).toBe('welcome back, Sam.');
  });
});
