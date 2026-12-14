import { useEffect, useState } from 'react';

export interface RunResult {
  status: 'ok' | 'error' | 'timeout';
  stdout: string;
  stderr: string;
  exitCode: number | null;
  durationMs: number;
  truncated: boolean;
}

export interface Diagnostic {
  severity: 'error' | 'warning' | 'info';
  code: string;
  line: number;
  column: number;
  message: string;
}

async function post<T>(path: string, payload: Record<string, string>): Promise<T> {
  let r: Response;
  try {
    r = await fetch(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('el runner no responde en 127.0.0.1:3311.');
  }
  if (r.status === 502 || r.status === 504) throw new Error('el runner no responde en 127.0.0.1:3311.');
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((body as { error?: string }).error ?? `El runner respondió ${r.status}`);
  return body as T;
}

export const runCode = (code: string) => post<RunResult>('/api/run', { code });
export const analyzeCode = (code: string) =>
  post<{ status: 'ok' | 'timeout'; diagnostics: Diagnostic[] }>('/api/analyze', { code });

export interface FlutterTestResult {
  /** ok = all tests pass; fallo = a test failed; error = it did not compile. */
  status: 'ok' | 'fallo' | 'error' | 'timeout';
  tests: Array<{ name: string; result: 'success' | 'failure' | 'error'; error?: string }>;
  prints: string[];
  compileError?: string;
  durationMs: number;
}

/** Widget exercises: the runner writes the code and its hidden test into a Flutter project and runs flutter test. */
export const flutterTest = (code: string, prueba: string) => post<FlutterTestResult>('/api/flutter-test', { code, prueba });

export type RunnerHealth = { state: 'comprobando' } | { state: 'listo'; dart: string } | { state: 'apagado' };

/** Polls the runner; slower when it is up, faster while waiting for it to start. */
export function useRunnerHealth(): RunnerHealth {
  const [health, setHealth] = useState<RunnerHealth>({ state: 'comprobando' });
  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const check = async () => {
      let next: RunnerHealth = { state: 'apagado' };
      try {
        const r = await fetch('/api/health');
        const j = (await r.json()) as { ok: boolean; dart: string | null };
        if (r.ok && j.ok && j.dart) next = { state: 'listo', dart: j.dart };
      } catch {
        /* runner off */
      }
      if (!alive) return;
      setHealth(next);
      timer = setTimeout(check, next.state === 'listo' ? 30_000 : 5_000);
    };
    check();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, []);
  return health;
}
