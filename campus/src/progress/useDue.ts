import { useMemo } from 'react';
import { allLessons } from '@/content';
import { dueCards } from '@/lib/srs';
import { today } from '@/lib/streak';
import { useProgress } from './store';

/** Cards unlock when their lesson is completed. */
export function useDueCards() {
  const progress = useProgress();
  return useMemo(() => {
    const unlocked = allLessons
      .filter((l) => progress.lessons[l.id]?.completedAt)
      .flatMap((l) => (l.tarjetas ?? []).map((t) => ({ ...t, leccion: l })));
    const ids = dueCards(
      unlocked.map((c) => c.id),
      progress.cards,
      today(),
    );
    return { unlocked, due: unlocked.filter((c) => ids.includes(c.id)) };
  }, [progress]);
}

export const useDueCount = () => useDueCards().due.length;
