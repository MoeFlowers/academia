import { describe, expect, it } from 'vitest';
import { addDays, currentStreak, recordActivity } from './streak';

describe('streak', () => {
  it('is zero with no activity', () => {
    expect(currentStreak([], '2026-12-14')).toBe(0);
  });

  it('counts consecutive days ending today', () => {
    expect(currentStreak(['2026-12-12', '2026-12-13', '2026-12-14'], '2026-12-14')).toBe(3);
  });

  it('still counts if the last day studied was yesterday', () => {
    expect(currentStreak(['2026-12-12', '2026-12-13'], '2026-12-14')).toBe(2);
  });

  it('breaks after a missed day', () => {
    expect(currentStreak(['2026-12-10', '2026-12-11'], '2026-12-14')).toBe(0);
  });

  it('recordActivity adds today once and keeps order', () => {
    expect(recordActivity(['2026-12-13'], '2026-12-14')).toEqual(['2026-12-13', '2026-12-14']);
    expect(recordActivity(['2026-12-14'], '2026-12-14')).toEqual(['2026-12-14']);
  });

  it('addDays crosses month boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});
