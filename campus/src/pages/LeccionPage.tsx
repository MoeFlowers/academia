import { Link, useLocation } from 'react-router';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { rutas } from '@/content';
import { findLesson } from '@/content/curriculum';
import { completeLesson, useProgress } from '@/progress/store';
import { NoEncontrada } from './NoEncontrada';
import { LessonBody } from '@/mdx/LessonBody';

export function LeccionPage() {
  const { pathname } = useLocation();
  const found = findLesson(rutas, pathname);
  const progress = useProgress();
  if (!found) return <NoEncontrada />;

  const { ruta, modulo, leccion, prev, next } = found;
  const done = Boolean(progress.lessons[leccion.id]?.completedAt);
  const Body = leccion.Component;
  const cards = leccion.tarjetas?.length ?? 0;

  return (
    <article className="mx-auto max-w-[44rem] px-5 py-10 lg:py-14 xl:mr-[max(1.25rem,calc((100%-44rem)/2+8rem))]">
      <nav aria-label="Ubicación" className="text-sm text-soft">
        <Link to={ruta.url} className="hover:text-ink">
          {ruta.titulo}
        </Link>
        <span aria-hidden> / </span>
        <Link to={`${ruta.url}#${modulo.id.split('/')[1]}`} className="hover:text-ink">
          Módulo {modulo.numero}
        </Link>
      </nav>
      <header className="mt-3 border-b border-line pb-6">
        <p className="font-mono text-sm text-soft">
          Lección {modulo.numero}.{leccion.numero} · {leccion.minutos} min
        </p>
        <h1 className="mt-2 text-[2rem] font-semibold leading-tight tracking-tight">{leccion.titulo}</h1>
        <p className="mt-3 font-serif text-lg text-soft">{leccion.resumen}</p>
      </header>

      <div className="prose-leccion mt-8">
        <LessonBody Body={Body} />
      </div>

      <footer className="mt-14 border-t border-line pt-6">
        <div className="flex flex-wrap items-center gap-4">
          {done ? (
            <p className="flex items-center gap-2 font-medium text-ok" role="status">
              <Check className="size-5" aria-hidden /> Completada el {formatDate(progress.lessons[leccion.id]!.completedAt!)}
            </p>
          ) : (
            <button
              type="button"
              onClick={() => completeLesson(leccion.id)}
              className="inline-flex h-12 items-center gap-2 rounded-sm bg-accent px-5 font-medium text-accent-ink hover:opacity-90"
            >
              <Check className="size-5" aria-hidden /> Marcar como completada
            </button>
          )}
          {cards > 0 && (
            <p className="text-sm text-soft">
              {done ? `Sus ${cards} tarjetas ya están en Repaso.` : `Al completarla se agregan ${cards} tarjetas a Repaso.`}
            </p>
          )}
        </div>

        <div className="mt-10 grid gap-3 sm:grid-cols-2">
          {prev ? (
            <Link to={prev.url} className="group rounded-md border border-line p-4 hover:border-accent">
              <span className="flex items-center gap-1.5 text-sm text-soft">
                <ArrowLeft className="size-4" aria-hidden /> Anterior
              </span>
              <span className="mt-1 block font-medium group-hover:text-accent">{prev.titulo}</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link to={next.url} className="group rounded-md border border-line p-4 text-right hover:border-accent">
              <span className="flex items-center justify-end gap-1.5 text-sm text-soft">
                Siguiente <ArrowRight className="size-4" aria-hidden />
              </span>
              <span className="mt-1 block font-medium group-hover:text-accent">{next.titulo}</span>
            </Link>
          )}
        </div>
      </footer>
    </article>
  );
}

function formatDate(day: string) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('es', { day: 'numeric', month: 'long' });
}
