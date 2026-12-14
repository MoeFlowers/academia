import { describe, expect, it } from 'vitest';
import { buildCurriculum, findLesson, nextLesson, type ContentFiles } from './curriculum';

const C = () => null;
const lesson = (titulo: string) => ({ default: C, frontmatter: { titulo, resumen: '', minutos: 10 } });
const modulo = (numero: number, titulo: string) => ({ numero, titulo, resumen: '', icono: 'box', temas: [] });

const files: ContentFiles = {
  rutas: { '../../content/flutter/ruta.json': { titulo: 'Dart y Flutter', resumen: '' } },
  modulos: {
    '../../content/flutter/02-poo/modulo.json': modulo(2, 'POO'),
    '../../content/flutter/01-dart/modulo.json': modulo(1, 'Dart'),
    '../../content/flutter/03-futuro/modulo.json': modulo(3, 'Futuro'),
  },
  lecciones: {
    '../../content/flutter/01-dart/02-funciones.mdx': lesson('Funciones'),
    '../../content/flutter/01-dart/01-tipos.mdx': lesson('Tipos'),
    '../../content/flutter/02-poo/01-clases.mdx': lesson('Clases'),
  },
  labs: {
    '../../content/flutter/01-dart/lab.mdx': {
      default: C,
      frontmatter: { titulo: 'Lab', resumen: '', comando: 'dart create x', criterios: ['a'] },
    },
  },
};

describe('buildCurriculum', () => {
  const [ruta] = buildCurriculum(files);

  it('orders modules and lessons by number', () => {
    expect(ruta.modulos.map((m) => m.titulo)).toEqual(['Dart', 'POO', 'Futuro']);
    expect(ruta.modulos[0].lecciones.map((l) => l.titulo)).toEqual(['Tipos', 'Funciones']);
  });

  it('builds ids and urls from paths', () => {
    expect(ruta.modulos[0].lecciones[0].id).toBe('flutter/01-dart/01-tipos');
    expect(ruta.modulos[0].lecciones[0].url).toBe('/flutter/01-dart/01-tipos');
    expect(ruta.modulos[0].lab?.url).toBe('/flutter/01-dart/lab');
  });

  it('marks modules without lessons as not ready', () => {
    expect(ruta.modulos.map((m) => m.listo)).toEqual([true, true, false]);
  });

  it('nextLesson walks across modules', () => {
    const done = new Set(['flutter/01-dart/01-tipos', 'flutter/01-dart/02-funciones']);
    expect(nextLesson(ruta, (id) => done.has(id))?.leccion.titulo).toBe('Clases');
  });

  it('findLesson links prev and next across modules', () => {
    const found = findLesson([ruta], '/flutter/01-dart/02-funciones');
    expect(found?.prev?.titulo).toBe('Tipos');
    expect(found?.next?.titulo).toBe('Clases');
  });

  it('throws on a lesson without module', () => {
    expect(() =>
      buildCurriculum({ ...files, lecciones: { '../../content/flutter/99-x/01-a.mdx': lesson('A') } }),
    ).toThrow(/sin modulo.json/);
  });
});
