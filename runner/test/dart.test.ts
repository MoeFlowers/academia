import { describe, expect, it } from 'vitest';
import { analyzeDart, resolveDartExe, runDart } from '../src/dart.ts';

const dartExe = resolveDartExe();

describe('runDart', () => {
  it('returns stdout of a valid program', async () => {
    const r = await runDart(dartExe, "void main() { print('hola'); }");
    expect(r.status).toBe('ok');
    expect(r.stdout.trim()).toBe('hola');
    expect(r.exitCode).toBe(0);
  });

  it('reports compile errors without crashing', async () => {
    const r = await runDart(dartExe, 'void main() { int x = "texto"; }');
    expect(r.status).toBe('error');
    expect(r.stderr + r.stdout).toMatch(/String/);
  });

  it('stops an infinite loop at the timeout', async () => {
    const started = Date.now();
    const r = await runDart(dartExe, 'void main() { while (true) {} }', { timeoutMs: 3000 });
    expect(r.status).toBe('timeout');
    expect(Date.now() - started).toBeLessThan(8000);
  });

  it('truncates huge output', async () => {
    const r = await runDart(dartExe, "void main() { for (var i = 0; i < 200000; i++) print('xxxxxxxxxx'); }", {
      maxOutputBytes: 1024,
    });
    expect(r.truncated).toBe(true);
    expect(r.stdout.length).toBeLessThanOrEqual(1024);
  });
});

describe('analyzeDart', () => {
  it('returns diagnostics with line numbers', async () => {
    const r = await analyzeDart(dartExe, 'void main() {\n  int x = "texto";\n}\n');
    expect(r.status).toBe('ok');
    const err = r.diagnostics.find((d) => d.severity === 'error');
    expect(err).toBeDefined();
    expect(err!.line).toBe(2);
  });

  it('returns no errors for clean code', async () => {
    const r = await analyzeDart(dartExe, "void main() {\n  print('hola');\n}\n");
    expect(r.diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
  });
});
