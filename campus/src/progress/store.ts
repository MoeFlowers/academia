import { useSyncExternalStore } from 'react';
import type { CardState } from '@/lib/srs';
import { recordActivity, today } from '@/lib/streak';

export interface LessonProgress {
  completedAt?: string;
  quiz?: { correctas: number; total: number };
  /** Lab criteria checked, by index. */
  checks?: number[];
}

export interface Progress {
  version: 1;
  lessons: Record<string, LessonProgress>;
  cards: Record<string, CardState>;
  activity: string[];
}

/** 'runner' = saved in data/progress.json; 'local' = only in this browser until the runner is back. */
export type SyncState = 'cargando' | 'runner' | 'local';

const LS_KEY = 'academia.progress';
const LS_PENDING = 'academia.progress.pending';

const empty = (): Progress => ({ version: 1, lessons: {}, cards: {}, activity: [] });

export function isProgress(v: unknown): v is Progress {
  if (typeof v !== 'object' || v === null) return false;
  const p = v as Partial<Progress>;
  return (
    p.version === 1 &&
    typeof p.lessons === 'object' && p.lessons !== null && !Array.isArray(p.lessons) &&
    typeof p.cards === 'object' && p.cards !== null && !Array.isArray(p.cards) &&
    Array.isArray(p.activity)
  );
}

function readLocal(): Progress | null {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(LS_KEY) ?? 'null');
    return isProgress(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

let state: Progress = readLocal() ?? empty();
let sync: SyncState = 'cargando';
const listeners = new Set<() => void>();
let saveTimer: ReturnType<typeof setTimeout> | undefined;

const emit = () => listeners.forEach((l) => l());

async function pushToRunner(p: Progress): Promise<boolean> {
  try {
    const r = await fetch('/api/progress', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(p),
    });
    return r.ok;
  } catch {
    return false;
  }
}

function setSync(next: SyncState) {
  if (sync !== next) {
    sync = next;
    emit();
  }
}

function persist() {
  localStorage.setItem(LS_KEY, JSON.stringify(state));
  localStorage.setItem(LS_PENDING, '1');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    if (await pushToRunner(state)) {
      localStorage.removeItem(LS_PENDING);
      setSync('runner');
    } else {
      setSync('local');
    }
  }, 400);
}

/**
 * Loads from the runner. If this browser has changes the runner never got
 * (it was off), those are newer and win.
 */
export async function connect(): Promise<void> {
  try {
    const r = await fetch('/api/progress');
    if (!r.ok) throw new Error(String(r.status));
    const remote: unknown = await r.json();
    if (localStorage.getItem(LS_PENDING) && readLocal()) {
      if (await pushToRunner(state)) localStorage.removeItem(LS_PENDING);
    } else if (isProgress(remote)) {
      state = remote;
      localStorage.setItem(LS_KEY, JSON.stringify(state));
    }
    sync = 'runner';
  } catch {
    sync = 'local';
  }
  emit();
}

export function update(fn: (p: Progress) => Progress) {
  state = fn(state);
  emit();
  persist();
}

export function replaceAll(p: Progress) {
  update(() => p);
}

export const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useProgress = () => useSyncExternalStore(subscribe, () => state);
export const useSync = () => useSyncExternalStore(subscribe, () => sync);

export function completeLesson(id: string) {
  update((p) => ({
    ...p,
    lessons: { ...p.lessons, [id]: { ...p.lessons[id], completedAt: p.lessons[id]?.completedAt ?? today() } },
    activity: recordActivity(p.activity, today()),
  }));
}

export function saveQuiz(id: string, correctas: number, total: number) {
  update((p) => ({ ...p, lessons: { ...p.lessons, [id]: { ...p.lessons[id], quiz: { correctas, total } } } }));
}

export function toggleCheck(labId: string, index: number) {
  update((p) => {
    const current = p.lessons[labId]?.checks ?? [];
    const checks = current.includes(index) ? current.filter((i) => i !== index) : [...current, index].sort();
    return { ...p, lessons: { ...p.lessons, [labId]: { ...p.lessons[labId], checks } } };
  });
}

export function saveCard(id: string, card: CardState) {
  update((p) => ({ ...p, cards: { ...p.cards, [id]: card }, activity: recordActivity(p.activity, today()) }));
}
