import { describe, expect, it } from 'vitest';
import { JOKES, JokeDeck, OUT_OF_JOKES } from '../src/lib/vesper/jokes';
import { ask, CHIPS, normalize, jokeBeats, TARGETS } from '../src/lib/vesper/answers';
import { run, type ShellEnv } from '../src/lib/vesper/shell';
import { EXCUSES, SECTIONS, arrivalBeat, sectionBeats, TOGGLE_BEAT } from '../src/lib/vesper/lines';
import { edgeSpot, flightPath, hasLane, laneSpot, laneWidth, lanes, sideFor, ASPECT, EDGE, MIN_LANE } from '../src/lib/vesper/geometry';

const seq = (...vals: number[]) => {
  let i = 0;
  return () => vals[i++ % vals.length]!;
};

describe('jokes', () => {
  it('has 20–30 jokes, each with a setup and a punchline', () => {
    expect(JOKES.length).toBeGreaterThanOrEqual(20);
    expect(JOKES.length).toBeLessThanOrEqual(30);
    for (const j of JOKES) {
      expect(j.setup.trim()).not.toBe('');
      expect(j.punch.trim()).not.toBe('');
    }
  });

  it('the deck hands out every joke once, then runs out, then reshuffles', () => {
    const deck = new JokeDeck(JOKES, seq(0.3, 0.7, 0.1));
    const seen = new Set<string>();
    for (let i = 0; i < JOKES.length; i++) seen.add(deck.next()!.setup);
    expect(seen.size).toBe(JOKES.length);
    expect(deck.next()).toBeNull();
    expect(deck.next()).not.toBeNull();
  });

  it('joke beats: sus setup, a pause, then laugh (or smirk when dry)', () => {
    const deck = new JokeDeck([{ setup: 'a', punch: 'b' }, { setup: 'c', punch: 'd', dry: true }], seq(0.99));
    const one = jokeBeats(deck);
    const two = jokeBeats(deck);
    const [laugh, dry] = one[0]!.text === 'a' ? [one, two] : [two, one];
    expect(laugh[0]!.expr).toBe('sus');
    expect(laugh[1]!.wait).toBeGreaterThan(0);
    expect(laugh[1]!.expr).toBe('laugh');
    expect(dry[1]!.expr).toBe('smirk');
    expect(jokeBeats(deck)[0]!.text).toBe(OUT_OF_JOKES);
  });
});

describe('ask vesper', () => {
  const ctx = () => ({ name: 'Sam', deck: new JokeDeck() });

  it('normalizes accents, case and punctuation', () => {
    expect(normalize('  Résumé?!  ')).toBe('resume');
    expect(normalize('Security+ cert')).toBe('security+ cert');
  });

  it('every chip has an answer', () => {
    for (const c of CHIPS) expect(ask(c.ask, ctx()).known, c.label).toBe(true);
  });

  it.each([
    ['projects', 'work', 'work'],
    ['show me what he built', 'work', 'work'],
    ['certs', 'certs', 'certs'],
    ['is he security+ certified', 'certs', 'certs'],
    ['résumé', 'resume', 'resume'],
    ['can i get his cv', 'resume', 'resume'],
    ['contact', 'contact', 'contact'],
    ['what is his email', 'contact', 'contact'],
    ['tryhackme rank', 'thm', 'thm'],
    ['does he play cricket', 'offduty', 'offduty'],
    ['where does he study', 'education', 'education'],
    ['any internship experience', 'experience', 'experience'],
  ])('%s → %s', (q, topic, target) => {
    const r = ask(q, ctx());
    expect(r.topic).toBe(topic);
    expect(r.target).toBe(target);
  });

  it('about him repeats the intro plus facts from site.ts', () => {
    const r = ask('about him', ctx());
    expect(r.topic).toBe('about');
    expect(r.facts?.length).toBeGreaterThanOrEqual(3);
    expect(r.facts!.join(' ')).toContain('Top 1%');
    expect(r.beats[0]!.text).toMatch(/he works/);
  });

  it('who are you / how did you know / jokes', () => {
    expect(ask('who are you?', ctx()).topic).toBe('who');
    expect(ask('How did you know all that?', ctx()).topic).toBe('how');
    expect(ask('tell me a joke', ctx()).beats).toHaveLength(2);
  });

  it('easter eggs', () => {
    expect(ask('hire him', ctx()).beats[0]!.text).toBe('finally. a person of taste.');
    expect(ask('hello', ctx()).beats[0]!.text).toBe('hello, Sam.');
    expect(ask('hi', { name: null, deck: new JokeDeck() }).beats[0]!.text).toBe('hello, traveller.');
    expect(ask('my password is hunter2', ctx()).topic).toBe('password');
    expect(ask('thanos', ctx()).beats[0]!.eyes).toBe('flash');
    expect(ask('are you real', ctx()).topic).toBe('real');
  });

  it('lurk switch and go home', () => {
    expect(ask('go home', ctx()).action).toBe('home');
    expect(ask('stop lurking', ctx()).action).toBe('lurk-off');
    expect(ask('lurk on', ctx()).action).toBe('lurk-on');
  });

  it('unknown → "dead, not psychic" and the chips', () => {
    const r = ask('qwertyuiop', ctx());
    expect(r.known).toBe(false);
    expect(r.beats[0]!.text).toMatch(/not psychic/);
    expect(ask('   ', ctx()).known).toBe(false);
  });

  it('every target has a scroll and a point selector', () => {
    for (const t of Object.values(TARGETS)) {
      expect(t.scroll).toBeTruthy();
      expect(t.at).toBeTruthy();
    }
  });
});

describe('live terminal', () => {
  const env = (over: Partial<ShellEnv> = {}): ShellEnv => ({
    user: 'sam',
    history: [],
    deck: new JokeDeck(),
    vim: false,
    now: () => new Date(2026, 10, 27, 21, 14, 3),
    ...over,
  });
  const text = (r: ReturnType<typeof run>) => r.out.map((o) => o.text).join('\n');

  it('help, ls, ls -la', () => {
    expect(text(run('help', env()))).toContain('sudo hire-me');
    expect(text(run('ls', env()))).toContain('resume.pdf');
    const la = text(run('ls -la', env()));
    expect(la).toContain('.secrets');
    expect(la).toContain('.keeper');
    expect(text(run('ls case-files', env()))).toContain('vantage/');
  });

  it('cat files', () => {
    expect(text(run('cat about.txt', env()))).toContain('defensive side');
    expect(text(run('cat resume.pdf', env()))).toContain('sudo hire-me');
    const s = run('cat .secrets', env());
    expect(text(s)).toBe('there are no secrets. only logs.');
    expect(s.say?.[0]!.expr).toBe('laugh');
  });

  it('whoami, history', () => {
    const w = run('whoami', env());
    expect(text(w)).toBe('sam');
    expect(w.say?.[0]!.text).toBe('you forgot already?');
    expect(text(run('history', env({ history: ['ls', 'whoami'] })))).toMatch(/1 {2}ls\n.*2 {2}whoami/);
  });

  it('nmap', () => {
    const r = run('nmap', env());
    expect(text(r)).toContain('22/tcp   filtered');
    expect(text(r)).toContain('443/tcp  open');
    expect(text(r)).toContain('1337/tcp');
    expect(text(r)).toContain('you wish');
    expect(r.say?.[0]!.text).toBe('scanning me? on my own box? cute.');
  });

  it('sudo', () => {
    const h = run('sudo hire-me', env());
    expect(h.action).toBe('hire');
    expect(h.say?.[0]!.text).toBe('finally. a person of taste.');
    for (const c of ['sudo su', 'sudo -i', 'su']) {
      const r = run(c, env());
      expect(text(r)).toBe('sam is not in the sudoers file. this incident will be reported.');
      expect(r.say?.[0]!.text).toBe('reported. to me.');
    }
  });

  it('rm -rf / gets angry', () => {
    for (const c of ['rm -rf /', 'sudo rm -rf /', 'rm -fr /*']) {
      const r = run(c, env());
      expect(r.say?.[0]!.expr, c).toBe('angry');
      expect(r.say?.[0]!.text).toBe('on MY box? logged. twice.');
    }
    expect(run('rm notes.txt', env()).say).toBeUndefined();
  });

  it('vim traps you until :q', () => {
    expect(run('vim', env()).action).toBe('vim-on');
    const stuck = run('help', env({ vim: true }));
    expect(stuck.action).toBeUndefined();
    expect(stuck.out).toHaveLength(0);
    const out = run(':q', env({ vim: true }));
    expect(out.action).toBe('vim-off');
    expect(out.say?.[0]!.text).toBe("you escaped vim. most don't.");
    expect(run(':wq!', env({ vim: true })).action).toBe('vim-off');
  });

  it('the small ones', () => {
    expect(text(run('ping keeper', env()))).toContain('ttl=666');
    expect(run('ping keeper', env()).say?.[0]!.text).toBe('always here.');
    expect(text(run('coffee', env()))).toContain('418');
    expect(run('matrix', env()).say?.[0]!.text).toBe('wrong portfolio. this one has standards.');
    expect(run('hack', env()).say?.[0]!.text).toBe('no.');
    expect(run('thanos', env()).say?.[0]!.text).toBe("i've been expecting you.");
    expect(run('fortune', env()).out.length).toBe(2);
    expect(text(run('date', env()))).toBe('Fri Nov 27 21:14:03 2026');
    expect(text(run('uptime', env()))).toContain('600 years');
    expect(run('clear', env()).action).toBe('clear');
    expect(run('exit', env()).action).toBe('exit');
  });

  it('unknown commands: ask vesper first, then command not found', () => {
    const q = run('show me the projects', env());
    expect(q.target).toBe('work');
    expect(q.say?.length).toBeGreaterThan(0);
    expect(text(run('frobnicate --now', env()))).toBe('bash: frobnicate: command not found');
  });

  it('echo keeps what they typed as plain text (rendered with textContent)', () => {
    expect(text(run('echo <img src=x onerror=alert(1)>', env()))).toBe('<img src=x onerror=alert(1)>');
  });
});

describe('lurking lines', () => {
  it('every homepage section has something to say, with a target (except contact: fun facts live there, Phase 7)', () => {
    for (const [key, s] of Object.entries(SECTIONS)) {
      const beats = sectionBeats(key as keyof typeof SECTIONS, () => 0);
      if (key === 'contact') expect(beats).toEqual([]);
      else expect(beats.length, key).toBeGreaterThan(0);
      for (const b of beats) expect(b.at, key).toBeTruthy();
      expect(s.el).toBeTruthy();
    }
  });

  it('achievements always open with Top 1%, then one random pick', () => {
    const a = sectionBeats('achievements', () => 0.99);
    expect(a).toHaveLength(2);
    expect(a[0]!.text).toMatch(/^top 1%/);
    expect(a[1]).toBe(SECTIONS.achievements.pool.at(-1));
  });

  it('the hero line is the same for everyone', () => {
    expect(sectionBeats('hero', () => 0.1)[0]!.text).toBe(sectionBeats('hero', () => 0.9)[0]!.text);
  });

  it('off-duty covers the fast bowler, the defender and the guitar', () => {
    const all = SECTIONS.offduty.pool.map((b) => b.text).join(' ');
    expect(all).toMatch(/fast bowler/);
    expect(all).toMatch(/defender/);
    expect(all).toMatch(/guitar/);
  });

  it('arrival uses the name only if there is one', () => {
    expect(arrivalBeat('Sam', false).text).toBe("welcome in, Sam. i'll be around.");
    expect(arrivalBeat(null, false).text).toBe("welcome in. i'll be around.");
    expect(arrivalBeat('Sam', true).text).toMatch(/^back again, Sam\./);
  });

  it('four excuses and a reminder about the tomb + the ghost switch', () => {
    expect(EXCUSES).toHaveLength(4);
    expect(TOGGLE_BEAT.text).toMatch(/tomb/);
    expect(TOGGLE_BEAT.text).toMatch(/ghost/);
  });
});

describe('lurk geometry', () => {
  it('lanes are the empty space either side of the text column', () => {
    expect(lanes(1920, 400, 1520)).toEqual({ left: 400, right: 400 });
    expect(hasLane(lanes(1920, 400, 1520))).toBe(true);
    expect(hasLane(lanes(1280, 72, 1208))).toBe(false);
  });

  it('picks the margin on the target side when both are usable', () => {
    const l = { left: 200, right: 200 };
    expect(sideFor(l, 300, 1600)).toBe('left');
    expect(sideFor(l, 1300, 1600)).toBe('right');
    expect(sideFor({ left: 40, right: 200 }, 300, 1600)).toBe('right');
  });

  it('his width fits the lane', () => {
    expect(laneWidth(MIN_LANE)).toBeLessThanOrEqual(MIN_LANE - 20);
    expect(laneWidth(900)).toBe(116);
  });

  it('stands so his shoulder lines up with the target, but stays on screen', () => {
    const l = { left: 300, right: 300 };
    const s = laneSpot(l, 'left', 1720, 1000, 500);
    expect(s.x + s.w).toBeLessThanOrEqual(300);
    const shoulder = s.y + s.w * ASPECT * ((122 + 12) / 284);
    expect(Math.abs(shoulder - 500)).toBeLessThan(2);
    const high = laneSpot(l, 'left', 1720, 1000, -400);
    expect(high.y).toBeGreaterThanOrEqual(0);
    const low = laneSpot(l, 'right', 1720, 1000, 5000);
    expect(low.y + low.w * ASPECT).toBeLessThanOrEqual(1000);
    expect(low.x).toBeGreaterThanOrEqual(1720 - 300);
  });

  it('edge mode: head over the bottom-left of the screen', () => {
    const s = edgeSpot(390, 844);
    expect(s.x).toBeLessThan(10);
    expect(s.y + s.w * ASPECT * EDGE).toBeCloseTo(844, 0);
  });
});

describe('wandering flight', () => {
  const box = { minX: 0, maxX: 180, minY: 40, maxY: 760 };
  const rng = (seed: number) => () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  it('starts and ends exactly where it should, and stays inside the box', () => {
    for (let s = 1; s < 30; s++) {
      const { frames } = flightPath({ x: 20, y: 120 }, { x: 60, y: 640 }, box, rng(s));
      expect(frames[0]).toMatchObject({ x: 20, y: 120, rot: 0 });
      expect(frames.at(-1)).toMatchObject({ x: 60, y: 640, rot: 0 });
      for (const f of frames) {
        expect(f.x).toBeGreaterThanOrEqual(box.minX);
        expect(f.x).toBeLessThanOrEqual(box.maxX);
        expect(f.y).toBeGreaterThanOrEqual(box.minY);
        expect(f.y).toBeLessThanOrEqual(box.maxY);
        expect(Math.abs(f.rot)).toBeLessThanOrEqual(15);
      }
    }
  });

  it("isn't a straight line: it wanders off the direct path", () => {
    const wide = { minX: 0, maxX: 1400, minY: 40, maxY: 800 };
    let maxOff = 0;
    const { frames } = flightPath({ x: 40, y: 400 }, { x: 1300, y: 400 }, wide, rng(7));
    for (const f of frames) maxOff = Math.max(maxOff, Math.abs(f.y - 400));
    expect(maxOff).toBeGreaterThan(30);
  });

  it('different seeds, different paths; same seed, same path', () => {
    const a = flightPath({ x: 20, y: 100 }, { x: 100, y: 600 }, box, rng(3)).frames;
    const b = flightPath({ x: 20, y: 100 }, { x: 100, y: 600 }, box, rng(4)).frames;
    const a2 = flightPath({ x: 20, y: 100 }, { x: 100, y: 600 }, box, rng(3)).frames;
    expect(a).toEqual(a2);
    expect(a).not.toEqual(b);
  });

  it('longer trips take longer, within limits', () => {
    const short = flightPath({ x: 20, y: 100 }, { x: 30, y: 200 }, box, rng(1)).ms;
    const long = flightPath({ x: 20, y: 100 }, { x: 160, y: 740 }, box, rng(1)).ms;
    expect(long).toBeGreaterThan(short);
    expect(short).toBeGreaterThanOrEqual(1300);
    expect(long).toBeLessThanOrEqual(3800);
  });
});

