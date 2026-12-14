/**
 * Runs every exercise of every lesson with the real Dart:
 *  - the starter code must compile and run (unless the fence says arranque="falla"),
 *  - every exercise with `esperado` must have a solution,
 *  - each solution must print exactly `esperado`.
 * Also checks that flashcard ids are unique across the whole content tree.
 *
 * Usage: pnpm --filter runner check:ejercicios [filtro-de-ruta]
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveDartExe, runDart } from '../src/dart.ts';

const contentDir = fileURLToPath(new URL('../../content', import.meta.url));
const filter = process.argv[2] ?? '';
const dart = resolveDartExe();

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.mdx') ? [p] : [];
  });
}

const parseMeta = (meta: string) =>
  Object.fromEntries([...meta.matchAll(/(\w+)="((?:[^"\\]|\\.)*)"/g)].map((m) => [m[1], m[2].replace(/\\n/g, '\n').replace(/\\"/g, '"')]));

const normalize = (s: string) => s.replace(/\r\n/g, '\n').trim();

interface Exercise {
  file: string;
  id: string;
  meta: Record<string, string>;
  code: string;
  solution?: string;
}

const files = walk(contentDir).filter((f) => relative(contentDir, f).replaceAll('\\', '/').includes(filter));
const exercises: Exercise[] = [];
const cardIds = new Map<string, string>();
const problems: string[] = [];

for (const file of files) {
  const text = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const rel = relative(contentDir, file).replaceAll('\\', '/');

  for (const m of text.matchAll(/^\s*- id: (\S+)\s*$/gm)) {
    const prev = cardIds.get(m[1]);
    if (prev) problems.push(`${rel}: tarjeta "${m[1]}" repetida (ya está en ${prev})`);
    cardIds.set(m[1], rel);
  }

  const byId = new Map<string, Exercise>();
  for (const m of text.matchAll(/^```dart (ejercicio|solucion)([^\n]*)\n([\s\S]*?)^```\s*$/gm)) {
    const meta = parseMeta(m[2]);
    if (m[1] === 'ejercicio') {
      const ex = { file: rel, id: meta.id, meta, code: m[3] };
      byId.set(meta.id, ex);
      exercises.push(ex);
    } else {
      const ex = byId.get(meta.para);
      if (!ex) problems.push(`${rel}: solución para "${meta.para}" sin ejercicio antes`);
      else ex.solution = m[3];
    }
  }
}

async function check(ex: Exercise) {
  const tag = `${ex.file} › ${ex.id}`;
  if (ex.meta.arranque !== 'falla') {
    const r = await runDart(dart, ex.code);
    if (r.status !== 'ok') problems.push(`${tag}: el código inicial no corre (${r.status})\n${r.stderr || r.stdout}`);
  }
  if (ex.meta.esperado !== undefined && !ex.solution) {
    problems.push(`${tag}: tiene esperado pero no solución`);
    return;
  }
  if (ex.solution) {
    const r = await runDart(dart, ex.solution);
    if (r.status !== 'ok') problems.push(`${tag}: la solución falla (${r.status})\n${r.stderr || r.stdout}`);
    else if (ex.meta.esperado !== undefined && normalize(r.stdout) !== normalize(ex.meta.esperado)) {
      problems.push(`${tag}: la solución imprime\n${normalize(r.stdout)}\npero se esperaba\n${normalize(ex.meta.esperado)}`);
    }
  }
}

const queue = [...exercises];
await Promise.all(
  Array.from({ length: 3 }, async () => {
    for (let ex = queue.shift(); ex; ex = queue.shift()) await check(ex);
  }),
);

console.log(`${files.length} lecciones, ${exercises.length} ejercicios, ${cardIds.size} tarjetas revisadas.`);
if (problems.length) {
  console.error(`\n${problems.length} problema(s):\n\n${problems.join('\n\n')}`);
  process.exit(1);
}
console.log('Todo en orden.');
