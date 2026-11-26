import { describe, expect, it } from 'vitest';
import { armAngle, gazeOffset, moodFor, visemeFor } from '../src/components/keeper/keeper';

describe('visemeFor', () => {
  it('maps letters to jaw shapes', () => {
    expect(visemeFor('a')).toBe('a');
    expect(visemeFor('A')).toBe('a');
    expect(visemeFor('o')).toBe('o');
    expect(visemeFor('u')).toBe('o');
    expect(visemeFor('e')).toBe('e');
    expect(visemeFor('i')).toBe('e');
    expect(visemeFor('m')).toBe('m');
    expect(visemeFor('p')).toBe('m');
    expect(visemeFor('t')).toBe('c');
    expect(visemeFor('7')).toBe('c');
  });
  it('closes the jaw on spaces, punctuation and emoji', () => {
    for (const ch of [' ', '.', ',', '?', '…', '😏']) expect(visemeFor(ch)).toBe('x');
  });
});

describe('moodFor', () => {
  it('follows the menacing / funny / nervous layers', () => {
    expect(moodFor('angry', 'idle')).toBe('menacing');
    expect(moodFor('sus', 'block')).toBe('menacing');
    expect(moodFor('laugh', 'idle')).toBe('funny');
    expect(moodFor('smirk', 'lean')).toBe('funny');
    expect(moodFor('idle', 'idle')).toBe('calm');
  });
  it('hiding (recruiters) is always nervous', () => {
    expect(moodFor('angry', 'hide')).toBe('nervous');
    expect(moodFor('smirk', 'hide')).toBe('nervous');
  });
});

describe('gazeOffset', () => {
  it('is centred on the eyes themselves', () => {
    expect(gazeOffset(0, 0)).toEqual([0, 0]);
  });
  it('stays inside the socket however far the target is', () => {
    const [x, y] = gazeOffset(5000, 0);
    expect(x).toBeCloseTo(2.6);
    expect(y).toBe(0);
    const [, dy] = gazeOffset(0, -5000);
    expect(dy).toBeCloseTo(-2);
  });
  it('moves less for near targets', () => {
    expect(gazeOffset(50, 0)[0]).toBeLessThan(gazeOffset(500, 0)[0]);
  });
});

describe('armAngle', () => {
  it('points straight at targets on his right', () => {
    expect(armAngle(100, 0)).toBe(0);
    expect(armAngle(100, 100)).toBe(45);
    expect(armAngle(100, -100)).toBe(-45);
  });
  it('clamps straight up/down to a reachable angle', () => {
    expect(armAngle(0, 100)).toBe(80);
    expect(armAngle(0, -100)).toBe(-70);
  });
  it('never points behind himself', () => {
    expect(armAngle(-100, 10)).toBe(80);
    expect(armAngle(-100, -10)).toBe(-70);
  });
});
