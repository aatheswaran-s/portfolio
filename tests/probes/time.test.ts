import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { clock, detectTime, timeMood } from '../../src/lib/probes/time';

describe('clock', () => {
  it('formats a 12-hour clock', () => {
    expect(clock(0, 5)).toBe('12:05 am');
    expect(clock(12, 0)).toBe('12:00 pm');
    expect(clock(23, 14)).toBe('11:14 pm');
  });
});

describe('timeMood (DECISIONS §4 order)', () => {
  const at = (hour: number, weekday: number, timeZone: string | null = 'Asia/Kolkata') => timeMood({ hour, weekday, timeZone });

  it('12–5am is late night, even on a weekend', () => {
    expect(at(2, 6)).toBe('late-night');
  });

  it('5–8am is early', () => {
    expect(at(6, 3)).toBe('early');
  });

  it('friday after 6pm', () => {
    expect(at(19, 5)).toBe('friday-night');
    expect(at(17, 5)).toBeNull();
  });

  it('weekends', () => {
    expect(at(14, 0)).toBe('weekend');
    expect(at(14, 6)).toBe('weekend');
  });

  it('other time zones on a normal weekday', () => {
    expect(at(14, 2, 'Europe/London')).toBe('elsewhere');
  });

  it('normal weekday hours at home: nothing to say', () => {
    expect(at(14, 2)).toBeNull();
    expect(at(14, 2, 'Asia/Calcutta')).toBeNull(); // Chrome's legacy alias for India
    expect(at(14, 2, null)).toBeNull();
  });
});

describe('detectTime', () => {
  beforeAll(() => {
    vi.stubEnv('TZ', 'UTC');
  });
  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it('reads the local clock and prints a `date`-style line', () => {
    const t = detectTime(new Date(Date.UTC(2026, 10, 26, 23, 14, 5)));
    expect(t).not.toBeNull();
    expect(t!.hour).toBe(23);
    expect(t!.weekdayName).toBe('Thursday');
    expect(t!.clock).toBe('11:14 pm');
    expect(t!.timeZone).toBe('UTC');
    expect(t!.dateLine).toMatch(/^Thu Nov 26 23:14:05 \S+ 2026$/);
  });

  it('rejects an invalid date', () => {
    expect(detectTime(new Date(NaN))).toBeNull();
  });
});
