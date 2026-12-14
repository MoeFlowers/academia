import { Link } from 'react-router';
import { rutas } from '@/content';
import { nextLesson } from '@/content/curriculum';
import { useProgress } from '@/progress/store';
import { useDueCards } from '@/progress/useDue';
import { currentStreak, today } from '@/lib/streak';
import { AnimatedNumber } from '@/components/vengeance/animated-number';
import { ModuloIcon } from '@/components/ModuloIcon';

export function Inicio() {
  const progress = useProgress();
  const { due } = useDueCards();
  const done = (id: string) => Boolean(progress.lessons[id]?.completedAt);
  const ruta = rutas[0];
  const next = ruta ? nextLesson(ruta, done) : null;
  const streak = currentStreak(progress.activity, today());
  const total = ruta?.modulos.reduce((n, m) => n + m.lecciones.length, 0) ?? 0;
  const completed = ruta?.modulos.reduce((n, m) => n + m.lecciones.filter((l) => done(l.id)).length, 0) ?? 0;
  const firstTime = completed === 0;

  if (!ruta) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-16">
        <h1 className="text-2xl font-semibold">No hay rutas todavía</h1>
        <p className="mt-2 text-soft">
          Crea <code className="font-mono">content/&lt;ruta&gt;/ruta.json</code> y un módulo con lecciones para empezar.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 lg:px-10 lg:py-14">
      {/* Focal point: the one thing to do now */}
      <section aria-labelledby="siguiente" className="grid gap-8 lg:grid-cols-[1fr_15rem] lg:items-end">
        <div>
          <p className="text-sm text-soft">{firstTime ? `Ruta ${ruta.titulo}` : 'Sigue donde quedaste'}</p>
          {next ? (
            <>
              <h1 id="siguiente" className="mt-2 max-w-[22ch] text-[2rem] font-semibold leading-tight tracking-tight sm:text-[2.5rem]">
                {next.leccion.titulo}
              </h1>
              <p className="mt-3 max-w-[60ch] font-serif text-lg text-soft">{next.leccion.resumen}</p>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Link
                  to={next.leccion.url}
                  className="inline-flex h-12 items-center rounded-sm bg-accent px-5 font-medium text-accent-ink hover:opacity-90"
                >
                  {firstTime ? 'Empezar la primera lección' : `Abrir lección ${next.modulo.numero}.${next.leccion.numero}`}
                </Link>
                <span className="text-sm text-soft">
                  Módulo {next.modulo.numero}: {next.modulo.titulo} · {next.leccion.minutos} min
                </span>
              </div>
            </>
          ) : (
            <>
              <h1 id="siguiente" className="mt-2 text-[2rem] font-semibold leading-tight">
                Terminaste todas las lecciones publicadas
              </h1>
              <p className="mt-3 max-w-[60ch] font-serif text-lg text-soft">
                Repasa tus tarjetas y trabaja los laboratorios mientras llegan los módulos que siguen.
              </p>
            </>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line lg:grid-cols-1">
          <Stat label="Días seguidos" value={streak} hint={streak === 0 ? 'Completa una lección para empezar la racha' : undefined} />
          <Link to="/repaso" className="block bg-paper p-4 hover:bg-raised">
            <dt className="text-sm text-soft">Tarjetas para hoy</dt>
            <dd className="mt-1 text-3xl font-semibold">
              <AnimatedNumber value={due.length} />
            </dd>
            {due.length === 0 && <dd className="mt-1 text-xs text-soft">Se desbloquean al completar lecciones</dd>}
          </Link>
        </dl>
      </section>

      {/* Module tree, compact */}
      <section aria-labelledby="avance" className="mt-16 lg:mt-20">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="avance" className="text-lg font-semibold">
            Tu avance
          </h2>
          <span className="font-mono text-sm tabular-nums text-soft">
            {completed}/{total} lecciones
          </span>
        </div>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {ruta.modulos.map((m) => {
            const hechas = m.lecciones.filter((l) => done(l.id)).length;
            const pct = m.lecciones.length ? hechas / m.lecciones.length : 0;
            return (
              <li key={m.id}>
                <Link
                  to={`${ruta.url}#${m.id.split('/')[1]}`}
                  className="grid grid-cols-[2rem_1fr_auto] items-center gap-3 py-3 hover:bg-raised sm:grid-cols-[2rem_1fr_10rem_4rem]"
                >
                  <ModuloIcon name={m.icono} className={`size-[18px] justify-self-center ${hechas > 0 ? 'text-accent' : 'text-soft'}`} />
                  <span className={m.listo ? 'text-ink' : 'text-soft'}>
                    <span className="font-mono text-sm text-soft">{String(m.numero).padStart(2, '0')}</span> {m.titulo}
                  </span>
                  {m.listo ? (
                    <>
                      <span className="hidden h-1.5 overflow-hidden rounded-full bg-line sm:block" aria-hidden>
                        <span className="block h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${pct * 100}%` }} />
                      </span>
                      <span className="text-right font-mono text-sm tabular-nums text-soft">
                        {hechas}/{m.lecciones.length}
                      </span>
                    </>
                  ) : (
                    <span className="text-right text-xs text-soft sm:col-span-2">En preparación</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="bg-paper p-4">
      <dt className="text-sm text-soft">{label}</dt>
      <dd className="mt-1 text-3xl font-semibold">
        <AnimatedNumber value={value} />
      </dd>
      {hint && <dd className="mt-1 text-xs text-soft">{hint}</dd>}
    </div>
  );
}
