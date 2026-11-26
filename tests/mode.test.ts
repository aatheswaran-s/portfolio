import { describe, expect, it } from 'vitest';
import { modeFromQuery } from '../src/lib/mode';

describe('recruiter view from the URL', () => {
  it('?r=1 on, ?r=0 off, anything else leaves it alone', () => {
    expect(modeFromQuery('?r=1')).toBe(true);
    expect(modeFromQuery('?utm_source=linkedin&r=1')).toBe(true);
    expect(modeFromQuery('?r=0')).toBe(false);
    expect(modeFromQuery('')).toBeNull();
    expect(modeFromQuery('?r=yes')).toBeNull();
    expect(modeFromQuery('?season=diwali')).toBeNull();
  });
});
