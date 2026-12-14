import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Stored shape. The campus owns the meaning of each field; the runner only
 * checks the top level so a bad write cannot wipe the file.
 */
export interface Progress {
  version: 1;
  lessons: Record<string, unknown>;
  cards: Record<string, unknown>;
  activity: string[];
}

export const emptyProgress = (): Progress => ({ version: 1, lessons: {}, cards: {}, activity: [] });

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function isProgress(v: unknown): v is Progress {
  return (
    isRecord(v) &&
    v.version === 1 &&
    isRecord(v.lessons) &&
    isRecord(v.cards) &&
    Array.isArray(v.activity) &&
    v.activity.every((d) => typeof d === 'string')
  );
}

export function readProgress(dataDir: string): Progress {
  const file = join(dataDir, 'progress.json');
  if (!existsSync(file)) return emptyProgress();
  const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'));
  return isProgress(parsed) ? parsed : emptyProgress();
}

export function writeProgress(dataDir: string, progress: Progress): void {
  mkdirSync(dataDir, { recursive: true });
  const file = join(dataDir, 'progress.json');
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, JSON.stringify(progress, null, 2), 'utf8');
  renameSync(tmp, file);
}
