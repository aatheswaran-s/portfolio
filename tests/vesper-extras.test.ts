import { describe, expect, it } from 'vitest';
import { SECRETS, readFound, markFound, KEY } from '../src/lib/vesper/secrets';
import { seasonFor, moodBeat, POKES, CASE_HOVER } from '../src/lib/vesper/lines';
import { filterCommands } from '../src/lib/vesper/palette';
import { run } from '../src/lib/vesper/shell';
import { ask } from '../src/lib/vesper/answers';
import { JokeDeck } from '../src/lib/vesper/jokes';
import type { KV } from '../src/lib/storage';

const mem = (init: Record<string, string> = {}): KV & { data: Record<string, string> } => {
  const data = { ...init };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v), removeItem: (k) => void delete data[k] };
};

describe('secrets', () => {
  it('twelve, unique ids, each with a name and a hint', () => {
    expect(SECRETS).toHaveLength(12);
    expect(new Set(SECRETS.map((s) => s.id)).size).toBe(12);
    for (const s of SECRETS) expect(s.name && s.hint).toBeTruthy();
  });

  it('marks once, counts up, ignores unknown ids', () => {
    const s = mem();
    expect(markFound(s, 'vim')).toBe(1);
    expect(markFound(s, 'vim')).toBeNull();
    expect(markFound(s, 'rm')).toBe(2);
    expect(markFound(s, 'nope')).toBeNull();
    expect(readFound(s)).toEqual(['vim', 'rm']);
  });

  it('a hand-edited value only keeps known ids', () => {
    expect(readFound(mem({ [KEY]: '["vim","<img src=x>",42,"vim","rm"]' }))).toEqual(['vim', 'rm']);
    expect(readFound(mem({ [KEY]: '{"a":1}' }))).toEqual([]);
    expect(readFound(mem({ [KEY]: 'not json' }))).toEqual([]);
    expect(readFound(null)).toEqual([]);
  });

  it('the shell and the chat flag the secrets they unlock', () => {
    const env = { user: 'sam', history: [], deck: new JokeDeck(), vim: false };
    expect(run('rm -rf /', env).secret).toBe('rm');
    expect(run('sudo su', env).secret).toBe('sudo');
    expect(run('cat .secrets', env).secret).toBe('secrets');
    expect(run('thanos', env).secret).toBe('thanos');
    expect(run(':q', { ...env, vim: true }).secret).toBe('vim');
    expect(run('fortune', env).joke).toBe(true);
    expect(run('tell me a joke', env).joke).toBe(true);
    expect(ask('thanos', { name: null, deck: new JokeDeck() }).secret).toBe('thanos');
    expect(ask('any easter eggs?', { name: null, deck: new JokeDeck() }).action).toBe('secrets');
  });

  it('man how-did-i-know opens the page', () => {
    const env = { user: 'sam', history: [], deck: new JokeDeck(), vim: false };
    expect(run('man how-did-i-know', env).action).toBe('how');
    expect(run('man ls', env).out[0]!.text).toMatch(/No manual entry/);
    expect(ask('how did you know all that?', { name: null, deck: new JokeDeck() }).link?.href).toBe('/how-did-i-know');
  });
});

describe('seasons and moods', () => {
  it('halloween, diwali (moves every year), december, and nothing otherwise', () => {
    expect(seasonFor(new Date(2026, 9, 31))).toBe('halloween');
    expect(seasonFor(new Date(2026, 10, 8))).toBe('diwali');
    expect(seasonFor(new Date(2026, 10, 10))).toBe('diwali');
    expect(seasonFor(new Date(2026, 10, 11))).toBeNull();
    expect(seasonFor(new Date(2027, 9, 29))).toBe('diwali');
    expect(seasonFor(new Date(2026, 11, 25))).toBe('december');
    expect(seasonFor(new Date(2027, 0, 1))).toBe('december');
    expect(seasonFor(new Date(2027, 0, 2))).toBeNull();
    expect(seasonFor(new Date(2026, 10, 27))).toBeNull();
    expect(seasonFor(new Date(2026, 5, 1))).toBeNull();
  });

  it('a season line wins over the hour; night and early morning get one; daytime none', () => {
    expect(moodBeat(2, 'diwali')!.text).toMatch(/diwali/);
    expect(moodBeat(2, null)!.text).toMatch(/can't sleep/);
    expect(moodBeat(6, null)!.text).toMatch(/up early/);
    expect(moodBeat(14, null)).toBeNull();
  });

  it('five pokes, the last one makes him move; a hover line per case', () => {
    expect(POKES).toHaveLength(5);
    expect(POKES.at(-1)!.text).toMatch(/moving/);
    expect(Object.keys(CASE_HOVER).sort()).toEqual(['argus', 'trustvox', 'vantage']);
  });
});

describe('jump bar matching', () => {
  const cmds = [
    { label: 'cd ~/about', hint: 'who he is', keywords: 'home top' },
    { label: 'cd work', hint: 'case files', keywords: 'projects' },
    { label: 'cat resume.pdf', hint: 'download the résumé', keywords: 'cv' },
    { label: 'open case-files/vantage', hint: 'Vantage', keywords: 'case projects soc' },
  ];

  it('empty query lists everything in order', () => {
    expect(filterCommands(cmds, '')).toEqual(cmds);
  });

  it('matches labels, hints and keywords; every word must match', () => {
    expect(filterCommands(cmds, 'projects').map((c) => c.label)).toEqual(['cd work', 'open case-files/vantage']);
    expect(filterCommands(cmds, 'résumé')[0]!.label).toBe('cat resume.pdf');
    expect(filterCommands(cmds, 'cv')[0]!.label).toBe('cat resume.pdf');
    expect(filterCommands(cmds, 'cd zzz')).toEqual([]);
  });

  it('label prefix first, a leading $ is ignored', () => {
    expect(filterCommands(cmds, '$ cd')[0]!.label).toBe('cd ~/about');
    expect(filterCommands(cmds, 'case')[0]!.label).toBe('open case-files/vantage');
  });
});
