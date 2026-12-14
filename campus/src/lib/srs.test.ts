import { describe, expect, it } from 'vitest';
import { dueCards, newCard, review } from './srs';

describe('SM-2 review', () => {
  it('a new card is due today', () => {
    expect(newCard('2026-12-14').due).toBe('2026-12-14');
  });

  it('first good answer schedules tomorrow, second in 6 days', () => {
    const a = review(newCard('2026-12-14'), 4, '2026-12-14');
    expect(a.due).toBe('2026-12-15');
    const b = review(a, 4, '2026-12-15');
    expect(b.due).toBe('2026-12-21');
    expect(b.reps).toBe(2);
  });

  it('third good answer multiplies the interval by ease', () => {
    let c = newCard('2026-12-01');
    c = review(c, 4, '2026-12-01');
    c = review(c, 4, '2026-12-02');
    c = review(c, 4, '2026-12-08');
    expect(c.interval).toBe(Math.round(6 * 2.5));
  });

  it('a failed answer resets reps and brings the card back tomorrow', () => {
    let c = newCard('2026-12-01');
    c = review(c, 5, '2026-12-01');
    c = review(c, 5, '2026-12-02');
    c = review(c, 0, '2026-12-08');
    expect(c.reps).toBe(0);
    expect(c.due).toBe('2026-12-09');
  });

  it('ease never drops below 1.3', () => {
    let c = newCard('2026-12-01');
    for (let i = 0; i < 20; i++) c = review(c, 3, '2026-12-01');
    expect(c.ease).toBeGreaterThanOrEqual(1.3);
  });
});

describe('dueCards', () => {
  it('returns unseen cards and cards due on or before today', () => {
    const ids = ['a', 'b', 'c'];
    const state = {
      a: { ...newCard('2026-12-10'), due: '2026-12-20' },
      b: { ...newCard('2026-12-10'), due: '2026-12-14' },
    };
    expect(dueCards(ids, state, '2026-12-14')).toEqual(['b', 'c']);
  });
});
