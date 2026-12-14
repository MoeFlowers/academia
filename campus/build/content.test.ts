/**
 * Compiles every lesson and lab with the same remark plugins as the site
 * and validates frontmatter, so a broken lesson fails here instead of
 * in the browser.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from '@mdx-js/mdx';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import remarkMdxFrontmatter from 'remark-mdx-frontmatter';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { remarkEjercicio } from './remark-ejercicio.ts';

const contentDir = fileURLToPath(new URL('../../content', import.meta.url));

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const all = walk(contentDir);
const mdx = all.filter((f) => f.endsWith('.mdx'));
const moduleDirs = all.filter((f) => f.endsWith('modulo.json')).map((f) => join(f, '..'));

const frontmatter = (text: string) => parse(text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '') as Record<string, unknown>;
const rel = (f: string) => relative(contentDir, f).replaceAll('\\', '/');

describe('content', () => {
  it('has lessons', () => {
    expect(mdx.length).toBeGreaterThan(0);
  });

  for (const file of mdx) {
    const name = rel(file);
    const isLab = file.endsWith('lab.mdx');

    it(`${name} compiles`, async () => {
      await compile(readFileSync(file, 'utf8'), {
        remarkPlugins: [remarkFrontmatter, [remarkMdxFrontmatter, { name: 'frontmatter' }], remarkGfm, remarkEjercicio],
      });
    });

    it(`${name} has valid frontmatter`, () => {
      const fm = frontmatter(readFileSync(file, 'utf8'));
      expect(typeof fm.titulo, 'titulo').toBe('string');
      expect(typeof fm.resumen, 'resumen').toBe('string');
      if (isLab) {
        expect(typeof fm.comando, 'comando').toBe('string');
        expect(Array.isArray(fm.criterios) && fm.criterios.length > 0, 'criterios').toBe(true);
      } else {
        expect(/^\d{2}-[a-z0-9-]+\.mdx$/.test(file.split(/[\\/]/).pop()!), 'nombre NN-slug.mdx').toBe(true);
        expect(typeof fm.minutos, 'minutos').toBe('number');
        const cards = (fm.tarjetas ?? []) as Array<Record<string, unknown>>;
        expect(cards.length, 'al menos 3 tarjetas').toBeGreaterThanOrEqual(3);
        for (const c of cards) {
          expect(typeof c.id === 'string' && typeof c.frente === 'string' && typeof c.reverso === 'string', JSON.stringify(c)).toBe(true);
        }
      }
    });
  }

  it('every module folder is valid JSON with the required fields', () => {
    for (const dir of moduleDirs) {
      const m = JSON.parse(readFileSync(join(dir, 'modulo.json'), 'utf8'));
      expect(typeof m.numero, rel(dir)).toBe('number');
      expect(typeof m.titulo, rel(dir)).toBe('string');
      expect(Array.isArray(m.temas), rel(dir)).toBe(true);
    }
  });
});
