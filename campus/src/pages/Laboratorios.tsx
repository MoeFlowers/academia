import { Link } from 'react-router';
import { FlaskConical } from 'lucide-react';
import { rutas } from '@/content';
import { useProgress } from '@/progress/store';

export function Laboratorios() {
  const progress = useProgress();
  const items = rutas.flatMap((r) => r.modulos.flatMap((m) => (m.lab ? [{ modulo: m, lab: m.lab }] : [])));

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 lg:px-10 lg:py-14">
      <h1 className="text-3xl font-semibold tracking-tight">Laboratorios</h1>
      <p className="mt-3 max-w-[62ch] font-serif text-lg text-soft">
        Proyectos reales para hacer en tu editor, fuera del navegador. Se crean en la carpeta <code className="font-mono text-base text-ink">labs/</code>,
        que nunca se sube a GitHub.
      </p>

      {items.length === 0 ? (
        <p className="mt-10 text-soft">Aún no hay laboratorios publicados.</p>
      ) : (
        <ul className="mt-10 divide-y divide-line border-y border-line">
          {items.map(({ modulo, lab }) => {
            const checks = progress.lessons[lab.id]?.checks?.length ?? 0;
            const total = lab.criterios.length;
            return (
              <li key={lab.id}>
                <Link to={lab.url} className="group grid grid-cols-[1.5rem_1fr_auto] items-start gap-3 py-4 hover:bg-raised">
                  <FlaskConical className={`mt-0.5 size-5 ${checks === total ? 'text-accent' : 'text-soft'}`} aria-hidden />
                  <span>
                    <span className="block text-sm text-soft">Módulo {modulo.numero}</span>
                    <span className="block font-medium group-hover:text-accent">{lab.titulo}</span>
                    <span className="mt-1 block text-[0.9375rem] text-soft">{lab.resumen}</span>
                  </span>
                  <span className="font-mono text-sm tabular-nums text-soft">
                    {checks}/{total}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
