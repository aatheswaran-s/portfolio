import { describe, expect, it } from 'vitest';
import { countSpec, easeOut, ordinal } from '../src/lib/count';

describe('count-up figures', () => {
  it('rankings count down to where they landed', () => {
    const top = countSpec('Top 1%')!;
    expect([top.from, top.to]).toEqual([100, 1]);
    expect(top.format(100)).toBe('Top 100%');
    expect(top.format(1)).toBe('Top 1%');
    const place = countSpec('7th')!;
    expect([place.from, place.to]).toEqual([100, 7]);
    expect(place.format(23)).toBe('23rd');
    expect(place.format(7)).toBe('7th');
  });

  it('numbers count up, keeping decimals and commas', () => {
    expect(countSpec('9.32')!.format(4.5)).toBe('4.50');
    expect(countSpec('9.32')!.format(9.32)).toBe('9.32');
    expect(countSpec('1,524')!.format(1524)).toBe('1,524');
    expect(countSpec('1,524')!.format(999.6)).toBe('1,000');
    expect(countSpec('295')!.format(0)).toBe('0');
  });

  it('words are left alone', () => {
    for (const t of ['IEEE', 'Most liked', 'Diamond', 'Top 100%', '']) expect(countSpec(t)).toBeNull();
  });

  it('ordinals and easing', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 101].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '101st']);
    expect(easeOut(0)).toBe(0);
    expect(easeOut(1)).toBe(1);
    expect(easeOut(0.5)).toBeGreaterThan(0.5);
  });
});
