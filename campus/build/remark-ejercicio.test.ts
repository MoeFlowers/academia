import { describe, expect, it } from 'vitest';
import { parseMeta, remarkEjercicio } from './remark-ejercicio.ts';

describe('remarkEjercicio', () => {
  it('parses quoted attributes with escaped newlines', () => {
    expect(parseMeta('ejercicio id="a" esperado="1\\n2"')).toEqual({ id: 'a', esperado: '1\n2' });
  });

  it('replaces dart ejercicio fences with an Ejercicio element and keeps other code', () => {
    const tree = {
      type: 'root',
      children: [
        { type: 'code', lang: 'dart', meta: 'ejercicio id="x"', value: "print('${a}');" },
        { type: 'code', lang: 'dart', meta: null, value: 'void main() {}' },
      ],
    };
    remarkEjercicio()(tree);
    const [first, second] = tree.children as Array<Record<string, unknown>>;
    expect(first.type).toBe('mdxJsxFlowElement');
    expect(first.name).toBe('Ejercicio');
    expect(first.attributes).toContainEqual({ type: 'mdxJsxAttribute', name: 'codigo', value: "print('${a}');" });
    expect(second.type).toBe('code');
  });

  it('attaches a following solucion fence to its exercise and removes it from the page', () => {
    const tree = {
      type: 'root',
      children: [
        { type: 'code', lang: 'dart', meta: 'ejercicio id="x"', value: 'a' },
        { type: 'code', lang: 'dart', meta: 'solucion para="x"', value: 'b' },
      ],
    };
    remarkEjercicio()(tree);
    expect(tree.children).toHaveLength(1);
    expect((tree.children[0] as Record<string, unknown>).attributes).toContainEqual({
      type: 'mdxJsxAttribute',
      name: 'solucion',
      value: 'b',
    });
  });

  it('turns a flutter exercise with its prueba into one element with tipo flutter', () => {
    const tree = {
      type: 'root',
      children: [
        { type: 'code', lang: 'flutter', meta: 'ejercicio id="w"', value: 'class A {}' },
        { type: 'code', lang: 'dart', meta: 'prueba para="w"', value: 'void main() {}' },
        { type: 'code', lang: 'flutter', meta: 'solucion para="w"', value: 'class A { }' },
      ],
    };
    remarkEjercicio()(tree);
    expect(tree.children).toHaveLength(1);
    const attrs = (tree.children[0] as unknown as { attributes: Array<{ name: string; value: string }> }).attributes;
    expect(attrs.find((a) => a.name === 'tipo')?.value).toBe('flutter');
    expect(attrs.find((a) => a.name === 'prueba')?.value).toBe('void main() {}');
    expect(attrs.find((a) => a.name === 'solucion')?.value).toBe('class A { }');
  });

  it('fails when a solucion points to an unknown exercise', () => {
    const tree = { type: 'root', children: [{ type: 'code', lang: 'dart', meta: 'solucion para="nope"', value: '' }] };
    expect(() => remarkEjercicio()(tree)).toThrow(/nope/);
  });

  it('fails loudly when an exercise has no id', () => {
    const tree = { type: 'root', children: [{ type: 'code', lang: 'dart', meta: 'ejercicio', value: '' }] };
    expect(() => remarkEjercicio()(tree)).toThrow(/sin id/);
  });
});
