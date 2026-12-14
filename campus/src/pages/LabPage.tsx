import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Check, Copy } from 'lucide-react';
import { rutas } from '@/content';
import { toggleCheck, useProgress } from '@/progress/store';
import { NoEncontrada } from './NoEncontrada';
import { LessonBody } from '@/mdx/LessonBody';
import { cn } from '@/lib/cn';
import { inlineCode } from '@/lib/inline-code';

export function LabPage() {
  const { ruta: rutaId, modulo: slug } = useParams();
  const modulo = rutas.find((r) => r.id === rutaId)?.modulos.find((m) => m.id === `${rutaId}/${slug}`);
  const progress = useProgress();
  const [copied, setCopied] = useState(false);
  if (!modulo?.lab) return <NoEncontrada />;

  const lab = modulo.lab;
  const checks = progress.lessons[lab.id]?.checks ?? [];
  const Body = lab.Component;

  const copy = async () => {
    await navigator.clipboard.writeText(lab.comando);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <article className="mx-auto max-w-[44rem] px-5 py-10 lg:py-14">
      <nav aria-label="Ubicación" className="text-sm text-soft">
        <Link to="/laboratorios" className="hover:text-ink">
          Laboratorios
        </Link>
        <span aria-hidden> / </span>
        <span>Módulo {modulo.numero}</span>
      </nav>
      <h1 className="mt-3 text-[2rem] font-semibold leading-tight tracking-tight">{lab.titulo}</h1>
      <p className="mt-3 font-serif text-lg text-soft">{lab.resumen}</p>

      <section className="mt-8 rounded-md border border-line bg-raised p-4" aria-labelledby="crear">
        <h2 id="crear" className="text-sm font-medium">
          Créalo en la carpeta de la academia
        </h2>
        <div className="mt-2 flex items-center gap-2">
          <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-sm">{lab.comando}</code>
          <button
            type="button"
            onClick={copy}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-sm border border-line px-3 text-sm hover:bg-paper"
          >
            {copied ? <Check className="size-4 text-ok" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            {copied ? 'Copiado' : 'Copiar'}
          </button>
        </div>
      </section>

      <div className="prose-leccion mt-8">
        <LessonBody Body={Body} />
      </div>

      <section className="mt-12 border-t border-line pt-6" aria-labelledby="criterios">
        <h2 id="criterios" className="text-lg font-semibold">
          Está terminado cuando
        </h2>
        <ul className="mt-4 space-y-2">
          {lab.criterios.map((c, i) => {
            const on = checks.includes(i);
            return (
              <li key={i}>
                <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-sm py-1.5 hover:bg-raised">
                  <input type="checkbox" checked={on} onChange={() => toggleCheck(lab.id, i)} className="peer sr-only" />
                  <span
                    className={cn(
                      'mt-0.5 grid size-5 shrink-0 place-items-center rounded-sm border peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent',
                      on ? 'border-accent bg-accent text-accent-ink' : 'border-line',
                    )}
                    aria-hidden
                  >
                    {on && <Check className="size-3.5" strokeWidth={3} />}
                  </span>
                  <span
                    className={cn('min-w-0 text-[0.9375rem] [overflow-wrap:anywhere] [&_code]:font-mono [&_code]:text-[0.88em]', on ? 'text-soft line-through' : 'text-ink')}
                    dangerouslySetInnerHTML={{ __html: inlineCode(c) }}
                  />
                </label>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 font-mono text-sm tabular-nums text-soft">
          {checks.length}/{lab.criterios.length} criterios
        </p>
      </section>
    </article>
  );
}
