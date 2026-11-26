import { describe, expect, it } from 'vitest';
import { detectBattery, formatDuration, normaliseBattery } from '../../src/lib/probes/battery';

describe('normaliseBattery', () => {
  it('skips exactly 100% + charging (desktops without a battery report this)', () => {
    expect(normaliseBattery({ level: 1, charging: true, chargingTime: 0, dischargingTime: Infinity })).toBeNull();
  });

  it('keeps 100% when unplugged', () => {
    expect(normaliseBattery({ level: 1, charging: false, chargingTime: Infinity, dischargingTime: Infinity })).toEqual({
      level: 100,
      charging: false,
      fullIn: null,
      left: null,
    });
  });

  it('rounds the level and keeps only meaningful times', () => {
    expect(normaliseBattery({ level: 0.684, charging: true, chargingTime: 2400, dischargingTime: Infinity })).toEqual({
      level: 68,
      charging: true,
      fullIn: 2400,
      left: null,
    });
    expect(normaliseBattery({ level: 0.3, charging: false, chargingTime: Infinity, dischargingTime: 7800 })).toEqual({
      level: 30,
      charging: false,
      fullIn: null,
      left: 7800,
    });
  });

  it('drops Infinity / 0 / NaN times', () => {
    const b = normaliseBattery({ level: 0.5, charging: true, chargingTime: Infinity, dischargingTime: 100 });
    expect(b?.fullIn).toBeNull();
    expect(b?.left).toBeNull();
    expect(normaliseBattery({ level: 0.5, charging: false, dischargingTime: NaN })?.left).toBeNull();
  });

  it('rejects junk', () => {
    expect(normaliseBattery(null)).toBeNull();
    expect(normaliseBattery({})).toBeNull();
    expect(normaliseBattery({ level: '0.5' })).toBeNull();
    expect(normaliseBattery({ level: 1.5 })).toBeNull();
  });
});

describe('formatDuration', () => {
  it('formats minutes and hours', () => {
    expect(formatDuration(2400)).toBe('40m');
    expect(formatDuration(7800)).toBe('2h 10m');
    expect(formatDuration(7200)).toBe('2h');
    expect(formatDuration(5)).toBe('1m');
  });
});

describe('detectBattery', () => {
  it('reads navigator.getBattery', async () => {
    const n = { getBattery: async () => ({ level: 0.14, charging: false, chargingTime: Infinity, dischargingTime: Infinity }) };
    expect((await detectBattery(n))?.level).toBe(14);
  });

  it('returns null when missing or failing', async () => {
    expect(await detectBattery({})).toBeNull();
    expect(await detectBattery({ getBattery: () => Promise.reject(new Error('denied')) })).toBeNull();
  });
});
