import { addDays } from './streak';

/** SM-2 state for one flashcard. */
export interface CardState {
  ease: number;
  interval: number;
  reps: number;
  due: string;
}

/** 0 = otra vez, 3 = difícil, 4 = bien, 5 = fácil */
export type Grade = 0 | 3 | 4 | 5;

export const newCard = (day: string): CardState => ({ ease: 2.5, interval: 0, reps: 0, due: day });

export function review(card: CardState, grade: Grade, day: string): CardState {
  if (grade < 3) {
    return { ...card, reps: 0, interval: 1, due: addDays(day, 1) };
  }
  const ease = Math.max(1.3, card.ease + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02)));
  const reps = card.reps + 1;
  const interval = reps === 1 ? 1 : reps === 2 ? 6 : Math.round(card.interval * card.ease);
  return { ease, interval, reps, due: addDays(day, interval) };
}

/** Card ids that should be reviewed today: never seen, or due on or before today. */
export function dueCards(ids: string[], state: Record<string, CardState | undefined>, day: string): string[] {
  return ids.filter((id) => {
    const s = state[id];
    return !s || s.due <= day;
  });
}
