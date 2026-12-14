import { lazy, Suspense, useCallback, useState } from 'react';
import { Check, Eye, Loader2, Play, RotateCcw, ScanSearch, TimerOff, TriangleAlert } from 'lucide-react';

// CodeMirror is the heaviest dependency; load it only on pages that have exercises.
const DartEditor = lazy(() => import('./DartEditor').then((m) => ({ default: m.DartEditor })));
import { analyzeCode, runCode, type Diagnostic, type RunResult } from '@/lib/runner';
import { cn } from '@/lib/cn';

type Panel =
  | { kind: 'vacio' }
  | { kind: 'ejecutando' }
  | { kind: 'analizando' }
  | { kind: 'salida'; result: RunResult }
  | { kind: 'analisis'; diagnostics: Diagnostic[] }
  | { kind: 'sin-runner'; message: string };

const draftKey = (id: string) => `academia.ejercicio.${id}`;

/**
 * An editable, runnable Dart snippet. Drafts stay in this browser so you can
 * leave a lesson and come back to your own code.
 */
export function Ejercicio({
  id,
  codigo,
  esperado,
  titulo,
  solucion,
}: {
  id: string;
  codigo: string;
  esperado?: string;
  titulo?: string;
  solucion?: string;
}) {
  const original = codigo.replace(/\n$/, '');
  const [code, setCode] = useState(() => localStorage.getItem(draftKey(id)) ?? original);
  const [panel, setPanel] = useState<Panel>({ kind: 'vacio' });
  const [showSolution, setShowSolution] = useState(false);

  const change = (v: string) => {
    setCode(v);
    if (v === original) localStorage.removeItem(draftKey(id));
    else localStorage.setItem(draftKey(id), v);
  };

  const run = useCallback(async () => {
    setPanel({ kind: 'ejecutando' });
    try {
      setPanel({ kind: 'salida', result: await runCode(code) });
    } catch (e) {
      setPanel({ kind: 'sin-runner', message: e instanceof Error ? e.message : String(e) });
    }
  }, [code]);

  const analyze = async () => {
    setPanel({ kind: 'analizando' });
    try {
      const r = await analyzeCode(code);
      setPanel({ kind: 'analisis', diagnostics: r.diagnostics });
    } catch (e) {
      setPanel({ kind: 'sin-runner', message: e instanceof Error ? e.message : String(e) });
    }
  };

  const busy = panel.kind === 'ejecutando' || panel.kind === 'analizando';
  const matches =
    panel.kind === 'salida' && esperado !== undefined && panel.result.status === 'ok' && normalize(panel.result.stdout) === normalize(esperado);

  return (
    <section className="not-prose my-8 overflow-hidden rounded-md border border-line font-sans" aria-label={titulo ?? 'Ejercicio'}>
      <header className="flex flex-wrap items-center gap-2 border-b border-line bg-paper px-3 py-2">
        <span className="mr-auto text-sm font-medium text-ink">{titulo ?? 'Pruébalo'}</span>
        <button
          type="button"
          onClick={() => change(original)}
          disabled={code === original || busy}
          className="inline-flex h-9 items-center gap-1.5 rounded-sm px-2.5 text-sm text-soft hover:bg-raised hover:text-ink disabled:opacity-40"
        >
          <RotateCcw className="size-4" aria-hidden /> Restablecer
        </button>
        <button
          type="button"
          onClick={analyze}
          disabled={busy}
          className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line px-2.5 text-sm text-ink hover:bg-raised disabled:opacity-50"
        >
          <ScanSearch className="size-4" aria-hidden /> Analizar
        </button>
        <button
          type="button"
          onClick={run}
          disabled={busy}
          className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-accent px-3 text-sm font-medium text-accent-ink hover:opacity-90 disabled:opacity-60"
          title="Ctrl + Enter"
        >
          <Play className="size-4" aria-hidden /> Ejecutar
        </button>
      </header>

      <Suspense
        fallback={
          <pre className="overflow-x-auto bg-raised px-4 py-3 font-mono text-[14px] leading-[1.4] text-ink" aria-busy="true">
            {code}
          </pre>
        }
      >
        <DartEditor value={code} onChange={change} onRun={run} label={`Código del ejercicio ${titulo ?? id}`} />
      </Suspense>

      <div className="border-t border-line bg-paper px-4 py-3 text-sm" aria-live="polite">
        <PanelView panel={panel} esperado={esperado} matches={matches} />
      </div>

      {solucion && (
        <div className="border-t border-line bg-paper px-4 py-2 text-sm">
          <button
            type="button"
            onClick={() => setShowSolution((s) => !s)}
            aria-expanded={showSolution}
            className="inline-flex h-9 items-center gap-1.5 text-soft hover:text-ink"
          >
            <Eye className="size-4" aria-hidden /> {showSolution ? 'Ocultar la solución' : 'Ver una solución'}
          </button>
          {showSolution && (
            <div className="pb-2">
              <p className="mt-1 text-soft">Intenta primero. Hay varias formas válidas; esta es una.</p>
              <pre className="mt-2 overflow-x-auto rounded-sm border border-line bg-raised p-3 font-mono text-[13px] leading-relaxed text-ink">
                {solucion.replace(/\n$/, '')}
              </pre>
              <button
                type="button"
                onClick={() => change(solucion.replace(/\n$/, ''))}
                className="mt-2 inline-flex h-9 items-center rounded-sm border border-line px-2.5 text-ink hover:bg-raised"
              >
                Copiar al editor
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

const normalize = (s: string) => s.replace(/\r\n/g, '\n').trim();

function PanelView({ panel, esperado, matches }: { panel: Panel; esperado?: string; matches: boolean }) {
  switch (panel.kind) {
    case 'vacio':
      return (
        <p className="text-soft">
          Edita el código y pulsa Ejecutar (o Ctrl + Enter).{' '}
          {esperado !== undefined && (
            <>
              Debe imprimir: <code className="font-mono text-ink">{esperado.split('\n')[0]}</code>
              {esperado.includes('\n') && ' …'}
            </>
          )}
        </p>
      );
    case 'ejecutando':
    case 'analizando':
      return (
        <p className="flex items-center gap-2 text-soft">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          {panel.kind === 'ejecutando' ? 'Compilando y ejecutando con tu Dart…' : 'Analizando con dart analyze…'}
        </p>
      );
    case 'sin-runner':
      return (
        <div className="text-err">
          <p className="flex items-center gap-2 font-medium">
            <TriangleAlert className="size-4" aria-hidden /> No se pudo hablar con el runner.
          </p>
          <p className="mt-1 text-soft">
            Arráncalo con <code className="font-mono text-ink">pnpm dev</code> en la carpeta de la academia. Detalle: {panel.message}
          </p>
        </div>
      );
    case 'analisis':
      return panel.diagnostics.length === 0 ? (
        <p className="flex items-center gap-2 text-ok">
          <Check className="size-4" aria-hidden /> Sin problemas: el analizador no encontró errores ni avisos.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {panel.diagnostics.map((d, i) => (
            <li key={i} className="flex gap-2">
              <span
                className={cn(
                  'shrink-0 font-mono text-xs uppercase leading-5',
                  d.severity === 'error' ? 'text-err' : d.severity === 'warning' ? 'text-ink' : 'text-soft',
                )}
              >
                {d.severity === 'error' ? 'error' : d.severity === 'warning' ? 'aviso' : 'info'}
              </span>
              <span className="text-ink">
                Línea {d.line}: {d.message} <span className="font-mono text-xs text-soft">({d.code})</span>
              </span>
            </li>
          ))}
        </ul>
      );
    case 'salida': {
      const r = panel.result;
      return (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-soft">
            {r.status === 'timeout' ? (
              <span className="flex items-center gap-1.5 font-medium text-err">
                <TimerOff className="size-4" aria-hidden /> Se detuvo a los 10 s. ¿Hay un bucle que nunca termina?
              </span>
            ) : r.status === 'error' ? (
              <span className="font-medium text-err">Terminó con error</span>
            ) : (
              <span>Salida</span>
            )}
            <span className="font-mono tabular-nums">{r.durationMs} ms</span>
            {r.truncated && <span>Salida recortada a 64 KB</span>}
          </div>
          {r.stdout && <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words font-mono text-[13px] text-ink">{r.stdout}</pre>}
          {r.stderr && <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words font-mono text-[13px] text-err">{r.stderr}</pre>}
          {!r.stdout && !r.stderr && r.status === 'ok' && <p className="text-soft">El programa no imprimió nada.</p>}
          {esperado !== undefined && r.status === 'ok' && (
            <p className={cn('flex items-center gap-2 rounded-sm px-2.5 py-1.5 font-medium', matches ? 'bg-ok-wash text-ok' : 'bg-raised text-ink')}>
              {matches ? (
                <>
                  <Check className="size-4" aria-hidden /> Correcto: imprime exactamente lo esperado.
                </>
              ) : (
                <>Todavía no. Se esperaba: <code className="font-mono">{esperado}</code></>
              )}
            </p>
          )}
        </div>
      );
    }
  }
}
