import { buildCurriculum, type LabMeta, type LeccionMeta, type ModuloMeta, type RutaMeta } from './curriculum';
import type { ComponentType } from 'react';

type Mdx<T> = { default: ComponentType; frontmatter: T };

export const rutas = buildCurriculum({
  rutas: import.meta.glob<RutaMeta>('../../../content/*/ruta.json', { eager: true, import: 'default' }),
  modulos: import.meta.glob<ModuloMeta>('../../../content/*/*/modulo.json', { eager: true, import: 'default' }),
  lecciones: import.meta.glob<Mdx<LeccionMeta>>('../../../content/*/*/[0-9]*.mdx', { eager: true }),
  labs: import.meta.glob<Mdx<LabMeta>>('../../../content/*/*/lab.mdx', { eager: true }),
});

export const allLessons = rutas.flatMap((r) => r.modulos.flatMap((m) => m.lecciones));
export const allLabs = rutas.flatMap((r) => r.modulos.flatMap((m) => (m.lab ? [m.lab] : [])));
