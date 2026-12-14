/**
 * Runs every exercise of every lesson with the real Dart:
 *  - the starter code must compile and run (unless the fence says arranque="falla"),
 *  - every exercise with `esperado` must have a solution,
 *  - each solution must print exactly `esperado`.
 * Flutter exercises (```flutter ejercicio) run their hidden ```dart prueba with flutter test:
 *  - they need a prueba and a solucion; the solution must pass every test,
 *  - the starter must compile (unless arranque="falla") and must NOT already pass.
 * Also checks that flashcard ids are unique across the whole content tree.
 *
 * Exercises run in parallel: each worker has its own Flutter project, because
 * one project runs one flutter test at a time. CHECK_WORKERS sets how many (3).
 * Prints one line per exercise as it goes, so a long run shows where it is.
 *
 * Usage: pnpm --filter runner check:ejercicios [filtro-de-ruta]
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveDartExe, runDart } from '../src/dart.ts';
import { FlutterRunner, resolveFlutterBin, type FlutterTestResult } from '../src/flutter.ts';

const contentDir = fileURLToPath(new URL('../../content', import.meta.url));
const filter = process.argv[2] ?? '';
const dart = resolveDartExe();
// Projects live under data/ (gitignored), so they never clash with the dev server's.
// One set per filter, so checks of different lessons can run at the same time.
const slug = filter.replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '');
const workers = Math.max(1, Number(process.env.CHECK_WORKERS) || 3);
const flutterBin = resolveFlutterBin();
const flutterPool = Array.from(
  { length: workers },
  (_, i) =>
    new FlutterRunner(
      flutterBin,
      fileURLToPath(new URL(`../../data/flutter-check${slug ? '-' + slug : ''}${i ? '-' + (i + 1) : ''}`, import.meta.url)),
    ),
);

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
  tipo: 'dart' | 'flutter';
  solution?: string;
  test?: string;
}

const files = walk(contentDir).filter((f) => relative(contentDir, f).replaceAll('\\', '/').includes(filter));
const exercises: Exercise[] = [];
const cardIds = new Map<string, string>();
const problems: string[] = [];

for (const file of files) {
  const text = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const rel = relative(contentDir, file).replaceAll('\\', '/');

  // Cards live in the frontmatter only; a lesson may show `- id:` inside an example code block.
  const frontmatter = /^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? '';
  for (const m of frontmatter.matchAll(/^\s*- id: (\S+)\s*$/gm)) {
    const prev = cardIds.get(m[1]);
    if (prev) problems.push(`${rel}: tarjeta "${m[1]}" repetida (ya está en ${prev})`);
    cardIds.set(m[1], rel);
  }

  const byId = new Map<string, Exercise>();
  for (const m of text.matchAll(/^```(dart|flutter) (ejercicio|solucion|prueba)([^\n]*)\n([\s\S]*?)^```\s*$/gm)) {
    const [, lang, kind, rawMeta, body] = m;
    const meta = parseMeta(rawMeta);
    if (kind === 'ejercicio') {
      const ex: Exercise = { file: rel, id: meta.id, meta, code: body, tipo: lang === 'flutter' ? 'flutter' : 'dart' };
      byId.set(meta.id, ex);
      exercises.push(ex);
    } else {
      const ex = byId.get(meta.para);
      if (!ex) problems.push(`${rel}: ${kind} para "${meta.para}" sin ejercicio antes`);
      else if (kind === 'prueba') ex.test = body;
      else ex.solution = body;
    }
  }
}

const describe = (r: FlutterTestResult) =>
  r.compileError ?? r.tests.filter((t) => t.result !== 'success').map((t) => `${t.name}: ${t.error ?? t.result}`).join('\n');

async function checkFlutter(ex: Exercise, tag: string, flutter: FlutterRunner, out: string[]) {
  if (!ex.test || !ex.solution) {
    out.push(`${tag}: un ejercicio flutter necesita prueba y solucion`);
    return;
  }
  const sol = await flutter.test(ex.solution, ex.test);
  if (sol.status !== 'ok') out.push(`${tag}: la solución no pasa la prueba (${sol.status})\n${describe(sol)}`);
  const start = await flutter.test(ex.code, ex.test);
  if (start.status === 'ok') out.push(`${tag}: el código inicial ya pasa la prueba; no hay nada que hacer`);
  else if (ex.meta.arranque !== 'falla' && start.status !== 'fallo') {
    out.push(`${tag}: el código inicial no compila (${start.status})\n${describe(start)}`);
  }
}

/** Runs one exercise and returns what is wrong with it (empty when it passes). */
async function check(ex: Exercise, flutter: FlutterRunner): Promise<string[]> {
  const out: string[] = [];
  const tag = `${ex.file} › ${ex.id}`;
  if (ex.tipo === 'flutter') {
    await checkFlutter(ex, tag, flutter, out);
    return out;
  }
  if (ex.meta.arranque !== 'falla') {
    const r = await runDart(dart, ex.code);
    if (r.status !== 'ok') out.push(`${tag}: el código inicial no corre (${r.status})\n${r.stderr || r.stdout}`);
  }
  if (ex.meta.esperado !== undefined && !ex.solution) {
    out.push(`${tag}: tiene esperado pero no solución`);
    return out;
  }
  if (ex.solution) {
    const r = await runDart(dart, ex.solution);
    if (r.status !== 'ok') out.push(`${tag}: la solución falla (${r.status})\n${r.stderr || r.stdout}`);
    else if (ex.meta.esperado !== undefined && normalize(r.stdout) !== normalize(ex.meta.esperado)) {
      out.push(`${tag}: la solución imprime\n${normalize(r.stdout)}\npero se esperaba\n${normalize(ex.meta.esperado)}`);
    }
  }
  return out;
}

const queue = [...exercises];
const pad = String(exercises.length).length;
let done = 0;
await Promise.all(
  flutterPool.map(async (flutter) => {
    for (let ex = queue.shift(); ex; ex = queue.shift()) {
      const fresh = await check(ex, flutter);
      problems.push(...fresh);
      done++;
      console.log(`[${String(done).padStart(pad)}/${exercises.length}] ${fresh.length ? 'FALLA' : 'ok   '} ${ex.file} › ${ex.id}`);
      for (const p of fresh) console.log(`  ${p.replace(/\n/g, '\n  ')}`);
    }
  }),
);

console.log(`${files.length} lecciones, ${exercises.length} ejercicios, ${cardIds.size} tarjetas revisadas.`);
if (problems.length) {
  console.error(`\n${problems.length} problema(s):\n\n${problems.join('\n\n')}`);
  process.exit(1);
}
console.log('Todo en orden.');
