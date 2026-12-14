import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

const etiquetas = {
  clave: 'Idea clave',
  cuidado: 'Cuidado',
  dato: 'En la práctica',
} as const;

/**
 * Margin note. On wide screens it floats into the right margin like an
 * annotated book; on narrow screens it sits inline.
 */
export function Nota({ tipo = 'clave', children }: { tipo?: keyof typeof etiquetas; children: ReactNode }) {
  return (
    <aside
      className={cn(
        'not-prose my-6 border-t pt-2 font-sans text-[0.9rem] leading-relaxed text-soft',
        'xl:float-right xl:clear-right xl:-mr-[17rem] xl:mt-1 xl:w-60',
        tipo === 'cuidado' ? 'border-err' : 'border-accent',
      )}
    >
      <p className={cn('mb-1 text-xs font-semibold', tipo === 'cuidado' ? 'text-err' : 'text-accent')}>{etiquetas[tipo]}</p>
      <div className="[overflow-wrap:anywhere] [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-ink [&_p+p]:mt-2">{children}</div>
    </aside>
  );
}
