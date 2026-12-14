import type { ComponentType } from 'react';

export interface Tarjeta {
  id: string;
  frente: string;
  reverso: string;
}

export interface LeccionMeta {
  titulo: string;
  resumen: string;
  minutos: number;
  tarjetas?: Tarjeta[];
}

export interface LabMeta {
  titulo: string;
  resumen: string;
  comando: string;
  criterios: string[];
}

export interface ModuloMeta {
  numero: number;
  titulo: string;
  resumen: string;
  icono: string;
  temas: string[];
}

export interface RutaMeta {
  titulo: string;
  resumen: string;
}

export interface Leccion extends LeccionMeta {
  id: string;
  url: string;
  numero: number;
  Component: ComponentType;
}

export interface Lab extends LabMeta {
  id: string;
  url: string;
  Component: ComponentType;
}

export interface Modulo extends ModuloMeta {
  id: string;
  url: string;
  lecciones: Leccion[];
  lab?: Lab;
  listo: boolean;
}

export interface Ruta extends RutaMeta {
  id: string;
  url: string;
  modulos: Modulo[];
}

interface MdxModule<T> {
  default: ComponentType;
  frontmatter: T;
}

export interface ContentFiles {
  rutas: Record<string, RutaMeta>;
  modulos: Record<string, ModuloMeta>;
  lecciones: Record<string, MdxModule<LeccionMeta>>;
  labs: Record<string, MdxModule<LabMeta>>;
}

/** "../../content/flutter/01-dart/02-tipos.mdx" -> ["flutter", "01-dart", "02-tipos.mdx"] */
const segments = (path: string) => path.split('/content/')[1].split('/');

/**
 * Builds the tree from file paths. Folder and file names carry the order,
 * so adding a lesson is just adding a numbered .mdx file.
 */
export function buildCurriculum(files: ContentFiles): Ruta[] {
  const rutas = new Map<string, Ruta>();
  for (const [path, meta] of Object.entries(files.rutas)) {
    const [id] = segments(path);
    rutas.set(id, { ...meta, id, url: `/${id}`, modulos: [] });
  }

  const modulos = new Map<string, Modulo>();
  for (const [path, meta] of Object.entries(files.modulos)) {
    const [rutaId, slug] = segments(path);
    const ruta = rutas.get(rutaId);
    if (!ruta) throw new Error(`Módulo sin ruta.json: ${path}`);
    const modulo: Modulo = { ...meta, id: `${rutaId}/${slug}`, url: `/${rutaId}/${slug}`, lecciones: [], listo: false };
    modulos.set(modulo.id, modulo);
    ruta.modulos.push(modulo);
  }

  for (const [path, mod] of Object.entries(files.lecciones)) {
    const [rutaId, slug, file] = segments(path);
    const modulo = modulos.get(`${rutaId}/${slug}`);
    if (!modulo) throw new Error(`Lección sin modulo.json: ${path}`);
    const name = file.replace(/\.mdx$/, '');
    modulo.lecciones.push({
      ...mod.frontmatter,
      id: `${modulo.id}/${name}`,
      url: `${modulo.url}/${name}`,
      numero: Number.parseInt(name, 10),
      Component: mod.default,
    });
  }

  for (const [path, mod] of Object.entries(files.labs)) {
    const [rutaId, slug] = segments(path);
    const modulo = modulos.get(`${rutaId}/${slug}`);
    if (!modulo) throw new Error(`Lab sin modulo.json: ${path}`);
    modulo.lab = { ...mod.frontmatter, id: `${modulo.id}/lab`, url: `${modulo.url}/lab`, Component: mod.default };
  }

  for (const ruta of rutas.values()) {
    ruta.modulos.sort((a, b) => a.numero - b.numero);
    for (const m of ruta.modulos) {
      m.lecciones.sort((a, b) => a.numero - b.numero);
      m.listo = m.lecciones.length > 0;
    }
  }
  return [...rutas.values()];
}

/** First lesson not completed, walking the tree in order. */
export function nextLesson(ruta: Ruta, completed: (id: string) => boolean): { modulo: Modulo; leccion: Leccion } | null {
  for (const modulo of ruta.modulos) {
    for (const leccion of modulo.lecciones) {
      if (!completed(leccion.id)) return { modulo, leccion };
    }
  }
  return null;
}

export function findLesson(rutas: Ruta[], url: string) {
  for (const ruta of rutas) {
    const all = ruta.modulos.flatMap((modulo) => modulo.lecciones.map((leccion) => ({ ruta, modulo, leccion })));
    const i = all.findIndex((x) => x.leccion.url === url);
    if (i >= 0) return { ...all[i], prev: all[i - 1]?.leccion, next: all[i + 1]?.leccion };
  }
  return null;
}
