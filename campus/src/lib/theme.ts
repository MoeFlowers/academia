import { useEffect, useSyncExternalStore } from 'react';

export type ThemeChoice = 'sistema' | 'claro' | 'oscuro';
const KEY = 'academia.theme';
const listeners = new Set<() => void>();

const read = (): ThemeChoice => {
  const v = localStorage.getItem(KEY);
  return v === 'claro' || v === 'oscuro' ? v : 'sistema';
};

const media = window.matchMedia('(prefers-color-scheme: dark)');

export function applyTheme(choice = read()) {
  const dark = choice === 'oscuro' || (choice === 'sistema' && media.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}

export function setTheme(choice: ThemeChoice) {
  localStorage.setItem(KEY, choice);
  applyTheme(choice);
  listeners.forEach((l) => l());
}

export function useTheme() {
  const choice = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
  );
  useEffect(() => {
    const onChange = () => applyTheme();
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  return choice;
}
