import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

export type RunStatus = 'ok' | 'error' | 'timeout';

export interface RunResult {
  status: RunStatus;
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

export interface AnalyzeResult {
  status: 'ok' | 'timeout';
  diagnostics: Diagnostic[];
}

export interface RunOptions {
  timeoutMs?: number;
  maxOutputBytes?: number;
}

const isWindows = process.platform === 'win32';

/**
 * Finds the real dart executable. On Windows `dart` on the PATH is a .bat
 * wrapper; spawning the .exe directly lets us kill it reliably on timeout.
 */
export function resolveDartExe(): string {
  if (process.env.DART_EXE) return process.env.DART_EXE;
  try {
    const finder = isWindows ? 'where' : 'which';
    const found = execFileSync(finder, ['dart'], { encoding: 'utf8' }).split(/\r?\n/)[0].trim();
    const sdkExe = join(dirname(found), 'cache', 'dart-sdk', 'bin', isWindows ? 'dart.exe' : 'dart');
    if (existsSync(sdkExe)) return sdkExe;
    return found;
  } catch {
    return 'dart';
  }
}

export function dartVersion(dartExe: string): string | null {
  const r = spawnSync(dartExe, ['--version'], { encoding: 'utf8', timeout: 15_000 });
  const text = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  return text.match(/\d+\.\d+\.\d+/)?.[0] ?? null;
}

function killTree(pid: number | undefined) {
  if (!pid) return;
  if (isWindows) {
    spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    try {
      process.kill(-pid, 'SIGKILL');
    } catch {
      /* already gone */
    }
  }
}

export interface Captured {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  timedOut: boolean;
  truncated: boolean;
  durationMs: number;
}

export function capture(
  exe: string,
  args: string[],
  cwd: string,
  timeoutMs: number,
  maxOutputBytes: number,
  shell = false,
  env?: NodeJS.ProcessEnv,
): Promise<Captured> {
  return new Promise((resolve) => {
    const started = Date.now();
    // shell: Windows can only start .bat files (flutter.bat) through cmd.
    const child = spawn(exe, args, { cwd, detached: !isWindows, windowsHide: true, shell, env: env ?? process.env });
    let stdout = '';
    let stderr = '';
    let truncated = false;
    let timedOut = false;

    const append = (current: string, chunk: Buffer) => {
      const room = maxOutputBytes - current.length;
      if (room <= 0) {
        truncated = true;
        return current;
      }
      const text = chunk.toString('utf8');
      if (text.length > room) truncated = true;
      return current + text.slice(0, room);
    };

    child.stdout.on('data', (c: Buffer) => {
      stdout = append(stdout, c);
      if (truncated) killTree(child.pid);
    });
    child.stderr.on('data', (c: Buffer) => {
      stderr = append(stderr, c);
    });

    const timer = setTimeout(() => {
      timedOut = true;
      killTree(child.pid);
    }, timeoutMs);

    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ stdout, stderr, exitCode: code, timedOut, truncated, durationMs: Date.now() - started });
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ stdout, stderr: String(err), exitCode: null, timedOut, truncated, durationMs: Date.now() - started });
    });
  });
}

function withTempFile<T>(code: string, fn: (dir: string, file: string) => Promise<T>): Promise<T> {
  const dir = mkdtempSync(join(tmpdir(), 'academia-run-'));
  const file = join(dir, 'main.dart');
  writeFileSync(file, code, 'utf8');
  return fn(dir, file).finally(() => {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
  });
}

export function runDart(dartExe: string, code: string, opts: RunOptions = {}): Promise<RunResult> {
  const timeoutMs = opts.timeoutMs ?? 10_000;
  const maxOutputBytes = opts.maxOutputBytes ?? 64 * 1024;
  return withTempFile(code, async (dir, file) => {
    const c = await capture(dartExe, [file], dir, timeoutMs, maxOutputBytes);
    const status: RunStatus = c.timedOut ? 'timeout' : c.exitCode === 0 || c.truncated ? 'ok' : 'error';
    return {
      status,
      stdout: c.stdout,
      stderr: c.stderr.replaceAll(file, 'main.dart'),
      exitCode: c.exitCode,
      durationMs: c.durationMs,
      truncated: c.truncated,
    };
  });
}

/** Parses `dart analyze --format=machine`: SEVERITY|TYPE|CODE|FILE|LINE|COL|LENGTH|MESSAGE */
export function parseMachineOutput(text: string): Diagnostic[] {
  const out: Diagnostic[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const parts = raw.split('|');
    if (parts.length < 8) continue;
    const sev = parts[0].toLowerCase();
    if (sev !== 'error' && sev !== 'warning' && sev !== 'info') continue;
    out.push({
      severity: sev,
      code: parts[2].toLowerCase(),
      line: Number(parts[4]),
      column: Number(parts[5]),
      message: parts.slice(7).join('|').replace(/\\(.)/g, '$1'),
    });
  }
  return out;
}

export function analyzeDart(dartExe: string, code: string, opts: RunOptions = {}): Promise<AnalyzeResult> {
  const timeoutMs = opts.timeoutMs ?? 30_000;
  return withTempFile(code, async (dir) => {
    const c = await capture(dartExe, ['--disable-analytics', 'analyze', '--format=machine', '.'], dir, timeoutMs, 256 * 1024);
    if (c.timedOut) return { status: 'timeout', diagnostics: [] };
    return { status: 'ok', diagnostics: parseMachineOutput(c.stdout + '\n' + c.stderr) };
  });
}
