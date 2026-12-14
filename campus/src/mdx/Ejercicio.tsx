import { lazy, Suspense, useCallback, useState } from 'react';
import { Check, Eye, FlaskConical, Loader2, Play, RotateCcw, ScanSearch, TimerOff, TriangleAlert, X } from 'lucide-react';

// CodeMirror is the heaviest dependency; load it only on pages that have exercises.
const DartEditor = lazy(() => import('./DartEditor').then((m) => ({ default: m.DartEditor })));
import { analyzeCode, flutterTest, runCode, type Diagnostic, type FlutterTestResult, type RunResult } from '@/lib/runner';
import { cn } from '@/lib/cn';

type Panel =
  | { kind: 'vacio' }
  | { kind: 'ejecutando' }
  | { kind: 'probando' }
  | { kind: 'pruebas'; result: FlutterTestResult }
  | { kind: 'analizando' }
  | { kind: 'salida'; result: RunResult }
  | { kind: 'analisis'; diagnostics: Diagnostic[] }
  | { kind: 'sin-runner'; message: string };

const draftKey = (id: string) => `academia.ejercicio.${id}`;

/**
 * An editable, runnable Dart snippet. Drafts stay in this browser so you can
 * leave a lesson and come back to your own code.
 * tipo="flutter": widget code checked by a hidden widget test (`prueba`) through flutter test.
 */
export function Ejercicio({
  id,
  codigo,
  esperado,
  titulo,
  solucion,
  tipo = 'dart',
  prueba,
}: {
  id: string;
  codigo: string;
  esperado?: string;
  titulo?: string;
  solucion?: string;
  tipo?: 'dart' | 'flutter';
  prueba?: string;
}) {
  const isFlutter = tipo === 'flutter';
  const original = codigo.replace(/\n$/, '');
  const [code, setCode] = useState(() => localStorage.getItem(draftKey(id)) ?? original);
  const [panel, setPanel] = useState<Panel>({ kind: 'vacio' });
  const [showSolution, setShowSolution] = useState(false);
  const [showTest, setShowTest] = useState(false);

  const change = (v: string) => {
    setCode(v);
    if (v === original) localStorage.removeItem(draftKey(id));
    else localStorage.setItem(draftKey(id), v);
  };

  const run = useCallback(async () => {
    setPanel({ kind: isFlutter ? 'probando' : 'ejecutando' });
    try {
      if (isFlutter) setPanel({ kind: 'pruebas', result: await flutterTest(code, prueba ?? '') });
      else setPanel({ kind: 'salida', result: await runCode(code) });
    } catch (e) {
      setPanel({ kind: 'sin-runner', message: e instanceof Error ? e.message : String(e) });
    }
  }, [code, isFlutter, prueba]);

  const analyze = async () => {
    setPanel({ kind: 'analizando' });
    try {
      const r = await analyzeCode(code);
      setPanel({ kind: 'analisis', diagnostics: r.diagnostics });
    } catch (e) {
      setPanel({ kind: 'sin-runner', message: e instanceof Error ? e.message : String(e) });
    }
  };

  const busy = panel.kind === 'ejecutando' || panel.kind === 'analizando' || panel.kind === 'probando';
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
        {!isFlutter && (
        <button
          type="button"
          onClick={analyze}
          disabled={busy}
          className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line px-2.5 text-sm text-ink hover:bg-raised disabled:opacity-50"
        >
          <ScanSearch className="size-4" aria-hidden /> Analizar
        </button>
        )}
        <button
          type="button"
          onClick={run}
          disabled={busy}
          className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-accent px-3 text-sm font-medium text-accent-ink hover:opacity-90 disabled:opacity-60"
          title="Ctrl + Enter"
        >
          {isFlutter ? <FlaskConical className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
          {isFlutter ? 'Probar' : 'Ejecutar'}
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
        <PanelView panel={panel} esperado={esperado} matches={matches} isFlutter={isFlutter} />
      </div>

      {isFlutter && prueba && (
        <div className="border-t border-line bg-paper px-4 py-2 text-sm">
          <button
            type="button"
            onClick={() => setShowTest((s) => !s)}
            aria-expanded={showTest}
            className="inline-flex h-9 items-center gap-1.5 text-soft hover:text-ink"
          >
            <FlaskConical className="size-4" aria-hidden /> {showTest ? 'Ocultar la prueba' : 'Ver la prueba que se aplica'}
          </button>
          {showTest && (
            <pre className="mb-2 mt-1 overflow-x-auto rounded-sm border border-line bg-raised p-3 font-mono text-[13px] leading-relaxed text-ink">
              {prueba.replace(/\n$/, '')}
            </pre>
          )}
        </div>
      )}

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

function PanelView({ panel, esperado, matches, isFlutter }: { panel: Panel; esperado?: string; matches: boolean; isFlutter: boolean }) {
  switch (panel.kind) {
    case 'vacio':
      if (isFlutter)
        return (
          <p className="text-soft">
            Escribe el widget y pulsa Probar (o Ctrl + Enter). Una prueba de widgets lo monta con flutter test y revisa lo que
            pinta. Tarda unos segundos.
          </p>
        );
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
    case 'probando':
      return (
        <p className="flex items-center gap-2 text-soft">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          {panel.kind === 'ejecutando'
            ? 'Compilando y ejecutando con tu Dart…'
            : panel.kind === 'probando'
              ? 'Montando el widget con flutter test…'
              : 'Analizando con dart analyze…'}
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
    case 'pruebas':
      return <PruebasView result={panel.result} />;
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

function PruebasView({ result: r }: { result: FlutterTestResult }) {
  if (r.status === 'timeout')
    return (
      <p className="flex items-center gap-1.5 font-medium text-err">
        <TimerOff className="size-4" aria-hidden /> flutter test no terminó a tiempo. ¿Hay una animación o un bucle que nunca se detiene?
      </p>
    );
  if (r.status === 'error')
    return (
      <div className="space-y-2">
        <p className="font-medium text-err">No compila</p>
        <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words font-mono text-[13px] text-err">{r.compileError}</pre>
      </div>
    );
  const passed = r.tests.filter((t) => t.result === 'success').length;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-x-3 text-xs text-soft">
        <span>
          {passed}/{r.tests.length} pruebas pasan
        </span>
        <span className="font-mono tabular-nums">{r.durationMs} ms</span>
      </div>
      <ul className="space-y-1.5">
        {r.tests.map((t, i) => (
          <li key={i}>
            <p className={cn('flex items-center gap-2', t.result === 'success' ? 'text-ok' : 'text-err')}>
              {t.result === 'success' ? <Check className="size-4 shrink-0" aria-hidden /> : <X className="size-4 shrink-0" aria-hidden />}
              <span className="text-ink">{t.name}</span>
            </p>
            {t.error && (
              <pre className="ml-6 mt-1 max-h-60 overflow-auto whitespace-pre-wrap break-words font-mono text-[12px] text-soft">{t.error}</pre>
            )}
          </li>
        ))}
      </ul>
      {r.prints.length > 0 && (
        <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words font-mono text-[13px] text-ink">{r.prints.join('\n')}</pre>
      )}
      {r.status === 'ok' && (
        <p className="flex items-center gap-2 rounded-sm bg-ok-wash px-2.5 py-1.5 font-medium text-ok">
          <Check className="size-4" aria-hidden /> Correcto: el widget pasa todas las pruebas.
        </p>
      )}
    </div>
  );
}
