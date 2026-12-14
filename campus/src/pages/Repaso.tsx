import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useDueCards } from '@/progress/useDue';
import { saveCard, useProgress } from '@/progress/store';
import { newCard, review, type Grade } from '@/lib/srs';
import { today } from '@/lib/streak';
import { rutas } from '@/content';
import { nextLesson } from '@/content/curriculum';
import { cn } from '@/lib/cn';

const grades: { grade: Grade; label: string; key: string }[] = [
  { grade: 0, label: 'Otra vez', key: '1' },
  { grade: 3, label: 'Difícil', key: '2' },
  { grade: 4, label: 'Bien', key: '3' },
  { grade: 5, label: 'Fácil', key: '4' },
];

export function Repaso() {
  const { due, unlocked } = useDueCards();
  const progress = useProgress();
  const [flipped, setFlipped] = useState(false);
  const [reviewedToday, setReviewedToday] = useState(0);
  const reduce = useReducedMotion();
  const card = due[0];

  const grade = (g: Grade) => {
    if (!card) return;
    const day = today();
    saveCard(card.id, review(progress.cards[card.id] ?? newCard(day), g, day));
    setFlipped(false);
    setReviewedToday((n) => n + 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!card || e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        setFlipped((f) => !f);
      }
      const g = grades.find((x) => x.key === e.key);
      if (g && flipped) grade(g.grade);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!card) {
    const next = rutas[0] ? nextLesson(rutas[0], (id) => Boolean(progress.lessons[id]?.completedAt)) : null;
    return (
      <div className="mx-auto max-w-2xl px-5 py-14 lg:py-20">
        <h1 className="text-2xl font-semibold">Repaso</h1>
        {unlocked.length === 0 ? (
          <>
            <p className="mt-3 font-serif text-lg text-soft">
              Todavía no tienes tarjetas. Cada lección trae unas cuantas y se agregan aquí cuando la marcas como completada.
            </p>
            {next && (
              <Link to={next.leccion.url} className="mt-6 inline-flex h-11 items-center rounded-sm bg-accent px-4 font-medium text-accent-ink">
                Ir a {next.leccion.titulo}
              </Link>
            )}
          </>
        ) : (
          <p className="mt-3 font-serif text-lg text-soft">
            {reviewedToday > 0 ? `Listo por hoy: repasaste ${reviewedToday} tarjetas.` : 'No tienes tarjetas pendientes hoy.'} Tienes{' '}
            {unlocked.length} en total; cada una vuelve cuando toca según cómo la respondiste.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-5 py-10 lg:py-14">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="text-2xl font-semibold">Repaso</h1>
        <p className="font-mono text-sm tabular-nums text-soft">{due.length} por repasar</p>
      </div>

      <div className="mt-8 [perspective:1200px]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={card.id}
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -12 }}
            transition={{ duration: 0.18 }}
          >
            <motion.button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              aria-label={flipped ? 'Ver la pregunta' : 'Ver la respuesta'}
              className="relative grid min-h-64 w-full text-left [transform-style:preserve-3d]"
              animate={{ rotateY: flipped && !reduce ? 180 : 0 }}
              transition={{ duration: reduce ? 0 : 0.45, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <Face side="front" hidden={flipped} leccion={card.leccion.titulo} text={card.frente} hint="Piensa la respuesta y pulsa (o Espacio) para voltear" />
              <Face side="back" hidden={!flipped} leccion={card.leccion.titulo} text={card.reverso} reduce={Boolean(reduce)} />
            </motion.button>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className={cn('mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4', !flipped && 'invisible')} aria-hidden={!flipped}>
        {grades.map((g) => (
          <button
            key={g.grade}
            type="button"
            onClick={() => grade(g.grade)}
            tabIndex={flipped ? 0 : -1}
            className={cn(
              'flex h-12 items-center justify-center gap-2 rounded-sm border text-[0.9375rem]',
              g.grade === 0 ? 'border-err text-err hover:bg-err-wash' : 'border-line hover:border-accent hover:bg-accent-wash',
            )}
          >
            {g.label} <kbd className="font-mono text-xs text-soft">{g.key}</kbd>
          </button>
        ))}
      </div>
    </div>
  );
}

function Face({
  side,
  hidden,
  text,
  leccion,
  hint,
  reduce,
}: {
  side: 'front' | 'back';
  hidden: boolean;
  text: string;
  leccion: string;
  hint?: string;
  reduce?: boolean;
}) {
  return (
    <div
      aria-hidden={hidden}
      className={cn(
        'col-start-1 row-start-1 flex flex-col rounded-md border border-line bg-raised p-6 [backface-visibility:hidden] sm:p-8',
        side === 'back' && !reduce && '[transform:rotateY(180deg)]',
        reduce && hidden && 'invisible',
      )}
    >
      <p className="text-xs text-soft">
        {side === 'front' ? 'Pregunta' : 'Respuesta'} · {leccion}
      </p>
      <p
        className="mt-4 flex-1 font-serif text-xl leading-relaxed text-ink [&_code]:font-mono [&_code]:text-[0.85em]"
        dangerouslySetInnerHTML={{ __html: inline(text) }}
      />
      {hint && <p className="mt-4 text-sm text-soft">{hint}</p>}
    </div>
  );
}

function inline(s: string) {
  const esc = s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return esc.replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\n/g, '<br>');
}
