import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Check, X } from 'lucide-react';
import { useParams } from 'react-router';
import { saveQuiz, useProgress } from '@/progress/store';
import { cn } from '@/lib/cn';

export interface Pregunta {
  p: string;
  opciones: string[];
  correcta: number;
  explicacion: string;
}

/** Each question locks after the first answer; the score is saved once all are answered. */
export function Quiz({ preguntas }: { preguntas: Pregunta[] }) {
  const params = useParams();
  const lessonId = `${params.ruta}/${params.modulo}/${params.leccion}`;
  const saved = useProgress().lessons[lessonId]?.quiz;
  const [answers, setAnswers] = useState<(number | null)[]>(() => preguntas.map(() => null));
  const reduce = useReducedMotion();

  const answer = (qi: number, oi: number) => {
    if (answers[qi] !== null) return;
    const next = answers.map((a, i) => (i === qi ? oi : a));
    setAnswers(next);
    if (next.every((a) => a !== null)) {
      saveQuiz(lessonId, next.filter((a, i) => a === preguntas[i].correcta).length, preguntas.length);
    }
  };

  const done = answers.every((a) => a !== null);
  const correctas = answers.filter((a, i) => a === preguntas[i].correcta).length;

  return (
    <section className="not-prose my-10 font-sans" aria-labelledby="quiz-titulo">
      <div className="flex items-baseline justify-between gap-4 border-b border-line pb-2">
        <h2 id="quiz-titulo" className="text-lg font-semibold">
          Comprueba lo que aprendiste
        </h2>
        {saved && !done && (
          <span className="text-sm text-soft">
            Última vez: {saved.correctas} de {saved.total}
          </span>
        )}
      </div>
      <ol className="mt-4 space-y-8">
        {preguntas.map((q, qi) => {
          const chosen = answers[qi];
          return (
            <li key={qi}>
              <p className="font-medium text-ink [&_code]:font-mono [&_code]:text-[0.88em]">
                {qi + 1}. <span dangerouslySetInnerHTML={{ __html: inlineCode(q.p) }} />
              </p>
              <div className="mt-3 grid gap-2" role="group" aria-label={`Opciones de la pregunta ${qi + 1}`}>
                {q.opciones.map((op, oi) => {
                  const isChosen = chosen === oi;
                  const isRight = oi === q.correcta;
                  const reveal = chosen !== null;
                  return (
                    <motion.button
                      key={oi}
                      type="button"
                      onClick={() => answer(qi, oi)}
                      disabled={reveal}
                      aria-pressed={isChosen}
                      animate={reduce || !isChosen ? undefined : isRight ? { scale: [1, 1.015, 1] } : { x: [0, -4, 4, 0] }}
                      transition={{ duration: 0.28 }}
                      className={cn(
                        'flex min-h-11 items-start gap-3 rounded-sm border px-3 py-2.5 text-left text-[0.9375rem] transition-colors',
                        !reveal && 'border-line hover:border-accent hover:bg-accent-wash',
                        reveal && isRight && 'border-ok bg-ok-wash text-ink',
                        reveal && isChosen && !isRight && 'border-err bg-err-wash text-ink',
                        reveal && !isChosen && !isRight && 'border-line text-soft',
                      )}
                    >
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center font-mono text-xs text-soft" aria-hidden>
                        {reveal && isRight ? <Check className="size-4 text-ok" /> : reveal && isChosen ? <X className="size-4 text-err" /> : String.fromCharCode(97 + oi)}
                      </span>
                      <span className="[&_code]:font-mono [&_code]:text-[0.88em]" dangerouslySetInnerHTML={{ __html: inlineCode(op) }} />
                    </motion.button>
                  );
                })}
              </div>
              {chosen !== null && (
                <p className="mt-3 text-[0.9375rem] text-soft">
                  <span className={cn('font-medium', chosen === q.correcta ? 'text-ok' : 'text-err')}>
                    {chosen === q.correcta ? 'Correcto. ' : 'No es esa. '}
                  </span>
                  <span className="[&_code]:font-mono [&_code]:text-ink" dangerouslySetInnerHTML={{ __html: inlineCode(q.explicacion) }} />
                </p>
              )}
            </li>
          );
        })}
      </ol>
      {done && (
        <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-line pt-4" role="status">
          <p className="text-ink">
            Acertaste {correctas} de {preguntas.length}.
          </p>
          <button
            type="button"
            onClick={() => setAnswers(preguntas.map(() => null))}
            className="inline-flex h-10 items-center rounded-sm border border-line px-3 text-sm hover:bg-raised"
          >
            Responder de nuevo
          </button>
        </div>
      )}
    </section>
  );
}

/** Escapes HTML, then turns `code` into <code>. Content is ours, but escaping keeps it honest. */
function inlineCode(s: string) {
  const esc = s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return esc.replace(/`([^`]+)`/g, '<code>$1</code>');
}
