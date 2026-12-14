import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createRunnerServer } from '../src/server.ts';

let server: Server;
let base: string;
let dataDir: string;
const ORIGIN = 'http://localhost:5180';

beforeAll(async () => {
  dataDir = mkdtempSync(join(tmpdir(), 'academia-test-'));
  server = createRunnerServer({ dataDir });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => {
  server.close();
  rmSync(dataDir, { recursive: true, force: true });
});

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  fetch(base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: ORIGIN, ...headers },
    body: JSON.stringify(body),
  });

describe('security', () => {
  it('rejects a foreign origin', async () => {
    const r = await post('/api/run', { code: 'void main() {}' }, { origin: 'https://evil.example' });
    expect(r.status).toBe(403);
  });

  it('rejects non-JSON content type', async () => {
    const r = await fetch(base + '/api/run', {
      method: 'POST',
      headers: { 'content-type': 'text/plain', origin: ORIGIN },
      body: 'void main() {}',
    });
    expect(r.status).toBe(415);
  });

  it('rejects oversized bodies', async () => {
    const r = await post('/api/run', { code: 'x'.repeat(200_000) });
    expect(r.status).toBe(413);
  });

  it('rejects a flutter test without prueba', async () => {
    const r = await post('/api/flutter-test', { code: 'class A {}' });
    expect(r.status).toBe(400);
  });

  it('rejects missing code', async () => {
    const r = await post('/api/run', { nope: 1 });
    expect(r.status).toBe(400);
  });
});

describe('endpoints', () => {
  it('health reports the dart version', async () => {
    const r = await fetch(base + '/api/health', { headers: { origin: ORIGIN } });
    const json = await r.json();
    expect(r.status).toBe(200);
    expect(json.dart).toMatch(/\d+\.\d+/);
  });

  it('runs code', async () => {
    const r = await post('/api/run', { code: "void main() { print(2 + 3); }" });
    const json = await r.json();
    expect(json.status).toBe('ok');
    expect(json.stdout.trim()).toBe('5');
  });

  it('starts with empty progress and persists what is saved', async () => {
    const first = await (await fetch(base + '/api/progress', { headers: { origin: ORIGIN } })).json();
    expect(first).toEqual({ version: 1, lessons: {}, cards: {}, activity: [] });

    const saved = { version: 1, lessons: { 'flutter/01/01': { completedAt: '2026-12-14' } }, cards: {}, activity: ['2026-12-14'] };
    const put = await fetch(base + '/api/progress', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', origin: ORIGIN },
      body: JSON.stringify(saved),
    });
    expect(put.status).toBe(200);
    expect(JSON.parse(readFileSync(join(dataDir, 'progress.json'), 'utf8'))).toEqual(saved);
  });

  it('rejects malformed progress', async () => {
    const put = await fetch(base + '/api/progress', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', origin: ORIGIN },
      body: JSON.stringify({ version: 1 }),
    });
    expect(put.status).toBe(400);
  });
});
