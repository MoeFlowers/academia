import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { analyzeDart, dartVersion, resolveDartExe, runDart } from './dart.ts';
import { isProgress, readProgress, writeProgress } from './progress.ts';
import { FlutterRunner, resolveFlutterBin } from './flutter.ts';
import { join } from 'node:path';

export interface RunnerOptions {
  dataDir: string;
  dartExe?: string;
  /** Reusable Flutter project for widget exercises. Defaults to <dataDir>/flutter-plantilla (local, not in git). */
  flutterProjectDir?: string;
}

const MAX_BODY = 100 * 1024;
const MAX_CONCURRENT = 2;

class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/**
 * Any web page the user visits can send requests to 127.0.0.1. Executing
 * code is remote code execution if we accept them, so only local origins
 * pass, and writes must be JSON (which forces a CORS preflight we never answer).
 */
function isLocalOrigin(origin: string | undefined): boolean {
  if (!origin) return true; // same-origin GETs and tools like curl send none
  try {
    const { hostname, protocol } = new URL(origin);
    return protocol === 'http:' && (hostname === 'localhost' || hostname === '127.0.0.1');
  } catch {
    return false;
  }
}

function readJson(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    if (!(req.headers['content-type'] ?? '').startsWith('application/json')) {
      reject(new HttpError(415, 'Content-Type must be application/json'));
      return;
    }
    let size = 0;
    let tooLarge = false;
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => {
      size += c.length;
      if (size > MAX_BODY) {
        // Keep draining so the client can read the 413 instead of a reset.
        if (!tooLarge) reject(new HttpError(413, 'Body too large'));
        tooLarge = true;
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      if (tooLarge) return;
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new HttpError(400, 'Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function send(res: ServerResponse, status: number, body: unknown) {
  if (res.headersSent) return;
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}

const codeFrom = (body: unknown): string => {
  if (typeof body !== 'object' || body === null || typeof (body as { code?: unknown }).code !== 'string') {
    throw new HttpError(400, 'Expected { code: string }');
  }
  return (body as { code: string }).code;
};

export function createRunnerServer(opts: RunnerOptions): Server {
  const dartExe = opts.dartExe ?? resolveDartExe();
  const flutter = new FlutterRunner(resolveFlutterBin(), opts.flutterProjectDir ?? join(opts.dataDir, 'flutter-plantilla'));
  let version: string | null | undefined;
  let running = 0;

  const guarded = async <T>(fn: () => Promise<T>): Promise<T> => {
    if (running >= MAX_CONCURRENT) throw new HttpError(429, 'Busy, try again in a moment');
    running++;
    try {
      return await fn();
    } finally {
      running--;
    }
  };

  return createServer(async (req, res) => {
    try {
      if (!isLocalOrigin(req.headers.origin)) throw new HttpError(403, 'Origin not allowed');
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');
      const route = `${req.method} ${url.pathname}`;

      switch (route) {
        case 'GET /api/health': {
          if (version === undefined) version = dartVersion(dartExe);
          return send(res, 200, { ok: version !== null, dart: version });
        }
        case 'POST /api/run': {
          const code = codeFrom(await readJson(req));
          return send(res, 200, await guarded(() => runDart(dartExe, code)));
        }
        case 'POST /api/analyze': {
          const code = codeFrom(await readJson(req));
          return send(res, 200, await guarded(() => analyzeDart(dartExe, code)));
        }
        case 'POST /api/flutter-test': {
          const body = await readJson(req);
          const code = codeFrom(body);
          const prueba = (body as { prueba?: unknown }).prueba;
          if (typeof prueba !== 'string') throw new HttpError(400, 'Expected { code: string, prueba: string }');
          return send(res, 200, await flutter.test(code, prueba));
        }
        case 'GET /api/progress':
          return send(res, 200, readProgress(opts.dataDir));
        case 'PUT /api/progress': {
          const body = await readJson(req);
          if (!isProgress(body)) throw new HttpError(400, 'Invalid progress shape');
          writeProgress(opts.dataDir, body);
          return send(res, 200, { ok: true });
        }
        default:
          throw new HttpError(404, 'Not found');
      }
    } catch (err) {
      if (err instanceof HttpError) return send(res, err.status, { error: err.message });
      console.error(err);
      return send(res, 500, { error: 'Internal error' });
    }
  });
}
