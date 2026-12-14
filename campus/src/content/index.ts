import { buildCurriculum, type LabMeta, type LeccionMeta, type ModuloMeta, type RutaMeta } from './curriculum';
import { lazy, type ComponentType } from 'react';

type Loader = () => Promise<ComponentType>;

/**
 * Frontmatter is read up front (titles, minutes, cards: the menus and the review
 * need it). The lesson body is a separate chunk loaded when you open the lesson.
 * `?frontmatter` is served by the mdx-frontmatter plugin in vite.config.ts.
 */
function withLazyBodies<T>(meta: Record<string, T>, bodies: Record<string, Loader>) {
  return Object.fromEntries(
    Object.entries(meta).map(([path, frontmatter]) => {
      const load = bodies[path];
      if (!load) throw new Error(`Sin cuerpo para ${path}`);
      return [path, { frontmatter, default: lazy(() => load().then((c) => ({ default: c }))) }];
    }),
  );
}

export const rutas = buildCurriculum({
  rutas: import.meta.glob<RutaMeta>('../../../content/*/ruta.json', { eager: true, import: 'default' }),
  modulos: import.meta.glob<ModuloMeta>('../../../content/*/*/modulo.json', { eager: true, import: 'default' }),
  lecciones: withLazyBodies(
    import.meta.glob<LeccionMeta>('../../../content/*/*/[0-9]*.mdx', { eager: true, import: 'default', query: '?frontmatter' }),
    import.meta.glob<ComponentType>('../../../content/*/*/[0-9]*.mdx', { import: 'default' }),
  ),
  labs: withLazyBodies(
    import.meta.glob<LabMeta>('../../../content/*/*/lab.mdx', { eager: true, import: 'default', query: '?frontmatter' }),
    import.meta.glob<ComponentType>('../../../content/*/*/lab.mdx', { import: 'default' }),
  ),
});

export const allLessons = rutas.flatMap((r) => r.modulos.flatMap((m) => m.lecciones));
export const allLabs = rutas.flatMap((r) => r.modulos.flatMap((m) => (m.lab ? [m.lab] : [])));
