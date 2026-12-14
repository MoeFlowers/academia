import { useRef, useState } from 'react';
import { Download, Monitor, Moon, Sun, Upload } from 'lucide-react';
import { setTheme, useTheme, type ThemeChoice } from '@/lib/theme';
import { isProgress, replaceAll, useProgress, useSync } from '@/progress/store';
import { today } from '@/lib/streak';
import { cn } from '@/lib/cn';

const temas: { value: ThemeChoice; label: string; icon: typeof Sun }[] = [
  { value: 'claro', label: 'Claro', icon: Sun },
  { value: 'oscuro', label: 'Oscuro', icon: Moon },
  { value: 'sistema', label: 'Según el sistema', icon: Monitor },
];

export function Ajustes() {
  const theme = useTheme();
  const progress = useProgress();
  const sync = useSync();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const exportar = () => {
    const blob = new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `academia-progreso-${today()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importar = async (file: File) => {
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (!isProgress(parsed)) throw new Error('El archivo no tiene el formato de progreso de la academia.');
      if (!confirm('Esto reemplaza tu progreso actual por el del archivo. ¿Continuar?')) return;
      replaceAll(parsed);
      setMsg({ ok: true, text: `Progreso importado: ${Object.keys(parsed.lessons).length} lecciones.` });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'No se pudo leer el archivo.' });
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-5 py-10 lg:py-14">
      <h1 className="text-3xl font-semibold tracking-tight">Ajustes</h1>

      <section className="mt-10" aria-labelledby="tema">
        <h2 id="tema" className="font-semibold">
          Tema
        </h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-labelledby="tema">
          {temas.map((t) => (
            <button
              key={t.value}
              type="button"
              role="radio"
              aria-checked={theme === t.value}
              onClick={() => setTheme(t.value)}
              className={cn(
                'flex h-12 items-center gap-2 rounded-sm border px-3 text-[0.9375rem]',
                theme === t.value ? 'border-accent bg-accent-wash font-medium' : 'border-line hover:bg-raised',
              )}
            >
              <t.icon className="size-[18px]" aria-hidden /> {t.label}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-12" aria-labelledby="datos">
        <h2 id="datos" className="font-semibold">
          Tu progreso
        </h2>
        <p className="mt-2 text-[0.9375rem] text-soft">
          {sync === 'runner'
            ? 'Se guarda en data/progress.json dentro de la academia, solo en tu máquina.'
            : 'El runner está apagado: tu progreso se guarda en este navegador y se copiará a data/progress.json cuando lo arranques.'}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={exportar} className="inline-flex h-11 items-center gap-2 rounded-sm border border-line px-4 hover:bg-raised">
            <Download className="size-[18px]" aria-hidden /> Exportar progreso
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex h-11 items-center gap-2 rounded-sm border border-line px-4 hover:bg-raised"
          >
            <Upload className="size-[18px]" aria-hidden /> Importar progreso
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void importar(f);
              e.target.value = '';
            }}
          />
        </div>
        {msg && (
          <p className={cn('mt-3 text-sm', msg.ok ? 'text-ok' : 'text-err')} role="status">
            {msg.text}
          </p>
        )}
      </section>
    </div>
  );
}
