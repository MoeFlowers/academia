import { useEffect } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import { Check, FlaskConical } from 'lucide-react';
import { rutas } from '@/content';
import { useProgress } from '@/progress/store';
import { ModuloIcon } from '@/components/ModuloIcon';
import { NoEncontrada } from './NoEncontrada';
import { cn } from '@/lib/cn';

export function RutaPage() {
  const { ruta: rutaId } = useParams();
  const ruta = rutas.find((r) => r.id === rutaId);
  const progress = useProgress();
  const reduce = useReducedMotion();
  const { hash } = useLocation();

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' });
  }, [hash]);

  if (!ruta) return <NoEncontrada />;
  const done = (id: string) => Boolean(progress.lessons[id]?.completedAt);

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 lg:px-10 lg:py-14">
      <header>
        <p className="text-sm text-soft">Ruta</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{ruta.titulo}</h1>
        <p className="mt-3 max-w-[62ch] font-serif text-lg text-soft">{ruta.resumen}</p>
      </header>

      <ol className="mt-12 space-y-10">
        {ruta.modulos.map((m) => {
          const hechas = m.lecciones.filter((l) => done(l.id)).length;
          const pct = m.lecciones.length ? hechas / m.lecciones.length : 0;
          const slug = m.id.split('/')[1];
          return (
            <li key={m.id} id={slug} className="scroll-mt-20">
              <div className="flex items-start gap-4">
                <span
                  className={cn(
                    'grid size-10 shrink-0 place-items-center rounded-md border',
                    pct === 1 ? 'border-accent bg-accent text-accent-ink' : hechas > 0 ? 'border-accent text-accent' : 'border-line text-soft',
                  )}
                >
                  <ModuloIcon name={m.icono} className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className={cn('text-lg font-semibold leading-snug', !m.listo && 'text-soft')}>
                    <span className="font-mono text-base font-normal text-soft">{String(m.numero).padStart(2, '0')}</span> {m.titulo}
                  </h2>
                  <p className="mt-1 text-[0.9375rem] text-soft">{m.resumen}</p>
                </div>
              </div>

              {m.listo ? (
                <div className="relative ml-5 mt-3 pl-9">
                  {/* Trunk: drawn up to your real progress */}
                  <span className="absolute left-0 top-0 bottom-5 w-px bg-line" aria-hidden />
                  <motion.span
                    className="absolute left-0 top-0 w-px origin-top bg-accent"
                    style={{ bottom: '1.25rem' }}
                    initial={reduce ? false : { scaleY: 0 }}
                    animate={{ scaleY: pct }}
                    transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1], delay: 0.1 }}
                    aria-hidden
                  />
                  <ul>
                    {m.lecciones.map((l) => {
                      const isDone = done(l.id);
                      return (
                        <li key={l.id} className="relative">
                          <span className="absolute -left-9 top-1/2 w-6 border-t border-line" aria-hidden />
                          <Link to={l.url} className="group flex min-h-11 items-center gap-3 rounded-sm py-1.5 pr-2 hover:bg-raised">
                            <span
                              className={cn(
                                'grid size-5 shrink-0 place-items-center rounded-sm border',
                                isDone ? 'border-accent bg-accent text-accent-ink' : 'border-line',
                              )}
                              aria-hidden
                            >
                              {isDone && <Check className="size-3.5" strokeWidth={3} />}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="text-ink group-hover:text-accent">{l.titulo}</span>
                              <span className="sr-only">{isDone ? ', completada' : ', pendiente'}</span>
                            </span>
                            <span className="shrink-0 font-mono text-xs tabular-nums text-soft">{l.minutos} min</span>
                          </Link>
                        </li>
                      );
                    })}
                    {m.lab && (
                      <li className="relative">
                        <span className="absolute -left-9 top-1/2 w-6 border-t border-line" aria-hidden />
                        <Link to={m.lab.url} className="group flex min-h-11 items-center gap-3 rounded-sm py-1.5 pr-2 hover:bg-raised">
                          <FlaskConical className="size-5 shrink-0 text-soft" aria-hidden />
                          <span className="flex-1 text-ink group-hover:text-accent">Laboratorio: {m.lab.titulo}</span>
                        </Link>
                      </li>
                    )}
                  </ul>
                </div>
              ) : (
                <div className="ml-14 mt-3">
                  <p className="text-xs font-medium text-soft">En preparación. Temas:</p>
                  <p className="mt-1 text-sm text-soft">{m.temas.join(' · ')}</p>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
