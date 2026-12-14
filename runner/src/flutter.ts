import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { capture } from './dart.ts';

export interface FlutterTestCase {
  name: string;
  result: 'success' | 'failure' | 'error';
  error?: string;
}

export interface FlutterTestResult {
  /** ok = all tests pass; fallo = a test failed; error = it did not compile or crashed. */
  status: 'ok' | 'fallo' | 'error' | 'timeout';
  tests: FlutterTestCase[];
  prints: string[];
  compileError?: string;
  durationMs: number;
}

export function resolveFlutterBin(): string {
  if (process.env.FLUTTER_BIN) return process.env.FLUTTER_BIN;
  try {
    const finder = process.platform === 'win32' ? 'where' : 'which';
    const lines = execFileSync(finder, ['flutter'], { encoding: 'utf8' }).split(/\r?\n/).map((l) => l.trim());
    // On Windows `where` lists both `flutter` (sh script) and `flutter.bat`.
    return lines.find((l) => l.endsWith('.bat')) ?? lines[0];
  } catch {
    return 'flutter';
  }
}

/**
 * Keeps what a learner needs from a failed widget test: the failure itself,
 * without the framework banner, the stack trace or absolute paths.
 */
export function cleanTestError(raw: string): string {
  let text = raw;
  const thrown = text.match(/was thrown running a test:\n([\s\S]*?)(\n\nWhen the exception was thrown|\n#\d|$)/);
  if (thrown) text = thrown[1];
  else text = text.split(/\n#\d+\s/)[0];
  return text
    .replace(/^Test failed\. See exception logs above\.\n?/m, '')
    .replace(/file:\/\/\/[^\s)]*[\\/](lib|test)[\\/]/g, '$1/')
    .trim();
}

/** Reads `flutter test --reporter json`: one JSON event per line, mixed with plain compiler output. */
export function parseJsonReporter(output: string) {
  const names = new Map<number, string>();
  const errors = new Map<number, string[]>();
  const reports = new Map<number, string[]>();
  const hidden = new Set<number>();
  const tests: FlutterTestCase[] = [];
  const prints: string[] = [];
  const plain: string[] = [];
  let success = false;

  for (const line of output.split(/\r?\n/)) {
    if (!line.trim()) continue;
    let ev: Record<string, unknown>;
    try {
      ev = JSON.parse(line);
    } catch {
      plain.push(line);
      continue;
    }
    switch (ev.type) {
      case 'testStart': {
        const t = ev.test as { id: number; name: string };
        names.set(t.id, t.name);
        break;
      }
      case 'print': {
        const message = String(ev.message);
        // The framework prints the real failure report and then sends a generic
        // "See exception logs above" error event. Treat the report as the error.
        if (message.includes('EXCEPTION CAUGHT BY FLUTTER TEST FRAMEWORK')) {
          const id = ev.testID as number;
          reports.set(id, [...(reports.get(id) ?? []), message]);
        } else prints.push(message);
        break;
      }
      case 'error': {
        const id = ev.testID as number;
        errors.set(id, [...(errors.get(id) ?? []), String(ev.error)]);
        break;
      }
      case 'testDone': {
        const id = ev.testID as number;
        // "loading <file>" is the compile phase, not a test. It is only visible when it fails.
        if (ev.hidden || names.get(id)?.startsWith('loading ')) {
          hidden.add(id);
          break;
        }
        const result = ev.result as FlutterTestCase['result'];
        const raw = reports.get(id) ?? errors.get(id);
        const err = raw?.map(cleanTestError).join('\n\n');
        tests.push(err ? { name: names.get(id) ?? '?', result, error: err } : { name: names.get(id) ?? '?', result });
        break;
      }
      case 'done':
        success = Boolean(ev.success);
        break;
    }
  }

  const hiddenErrors = [...hidden].flatMap((id) => errors.get(id) ?? []);
  return { tests, prints, success, plain, hiddenErrors };
}

/** Keeps the compiler lines that point at the student's code and drops tool noise. */
function cleanCompileError(plain: string[], hiddenErrors: string[]): string {
  const relevant = plain.filter((l) => /lib[\\/]ejercicio\.dart|test[\\/]ejercicio_test\.dart|Error:|error:/.test(l));
  const text = (relevant.length ? relevant : [...plain, ...hiddenErrors]).join('\n');
  return text.replace(/[A-Za-z]:[^\s:]*[\\/](lib|test)[\\/]/g, '$1/').slice(0, 8000);
}

/**
 * Runs widget tests in one reusable Flutter project, created offline on first use.
 * Runs are serialized: they share the project folder, and each takes a few seconds.
 */
export class FlutterRunner {
  private queue: Promise<unknown> = Promise.resolve();
  private readonly bin: string;
  private readonly projectDir: string;

  constructor(bin: string, projectDir: string) {
    this.bin = bin;
    this.projectDir = projectDir;
  }

  private async ensureProject(): Promise<string | null> {
    if (existsSync(join(this.projectDir, 'pubspec.yaml')) && existsSync(join(this.projectDir, '.dart_tool'))) return null;
    mkdirSync(dirname(this.projectDir), { recursive: true });
    const c = await capture(
      this.bin,
      ['create', '--offline', '-e', '--platforms=web', '--project-name', 'ejercicio', this.projectDir],
      dirname(this.projectDir),
      180_000,
      64 * 1024,
      true,
    );
    if (c.exitCode !== 0) return `No se pudo crear el proyecto de ejercicios con flutter create:\n${c.stderr || c.stdout}`;
    mkdirSync(join(this.projectDir, 'test'), { recursive: true });
    return null;
  }

  test(code: string, testCode: string, timeoutMs = 90_000): Promise<FlutterTestResult> {
    const run = this.queue.then(() => this.runOnce(code, testCode, timeoutMs));
    this.queue = run.catch(() => undefined);
    return run;
  }

  private async runOnce(code: string, testCode: string, timeoutMs: number): Promise<FlutterTestResult> {
    const started = Date.now();
    const setupError = await this.ensureProject();
    if (setupError) return { status: 'error', tests: [], prints: [], compileError: setupError, durationMs: Date.now() - started };

    writeFileSync(join(this.projectDir, 'lib', 'ejercicio.dart'), code, 'utf8');
    writeFileSync(join(this.projectDir, 'test', 'ejercicio_test.dart'), testCode, 'utf8');

    const c = await capture(
      this.bin,
      ['test', '--no-pub', '--reporter', 'json', 'test/ejercicio_test.dart'],
      this.projectDir,
      timeoutMs,
      512 * 1024,
      true,
    );
    const durationMs = Date.now() - started;
    if (c.timedOut) return { status: 'timeout', tests: [], prints: [], durationMs };

    const parsed = parseJsonReporter(c.stdout + '\n' + c.stderr);
    if (parsed.tests.length === 0) {
      return {
        status: 'error',
        tests: [],
        prints: parsed.prints,
        compileError: cleanCompileError(parsed.plain, parsed.hiddenErrors) || 'flutter test no ejecutó ninguna prueba.',
        durationMs,
      };
    }
    const allPass = parsed.tests.every((t) => t.result === 'success');
    return { status: allPass ? 'ok' : 'fallo', tests: parsed.tests, prints: parsed.prints, durationMs };
  }
}
