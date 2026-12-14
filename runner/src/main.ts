import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { createRunnerServer } from './server.ts';
import { dartVersion, resolveDartExe } from './dart.ts';

const PORT = Number(process.env.RUNNER_PORT ?? 3311);
const dataDir = resolve(fileURLToPath(new URL('../../data', import.meta.url)));
const dartExe = resolveDartExe();

const server = createRunnerServer({ dataDir, dartExe });
server.listen(PORT, '127.0.0.1', () => {
  const v = dartVersion(dartExe);
  console.log(`runner en http://127.0.0.1:${PORT}`);
  console.log(v ? `Dart ${v} (${dartExe})` : 'Dart no encontrado: instala Flutter o define DART_EXE');
  console.log(`progreso en ${dataDir}`);
});
