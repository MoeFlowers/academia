/**
 * Turns a fenced block like
 *
 *   ```dart ejercicio id="m1-l1-a" esperado="Hola"
 *   void main() {}
 *   ```
 *
 * into <Ejercicio id="m1-l1-a" esperado="Hola" codigo="..." />.
 * Writing exercises as fences keeps Dart's `${}` interpolation safe from
 * JavaScript template literals.
 */
interface Node {
  type: string;
  lang?: string | null;
  meta?: string | null;
  value?: string;
  children?: Node[];
  [key: string]: unknown;
}

export function parseMeta(meta: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  for (const m of meta.matchAll(/(\w+)="((?:[^"\\]|\\.)*)"/g)) {
    attrs[m[1]] = m[2].replace(/\\n/g, '\n').replace(/\\"/g, '"');
  }
  return attrs;
}

export function remarkEjercicio() {
  return (tree: Node) => {
    const visit = (node: Node) => {
      if (!node.children) return;
      node.children = node.children.map((child) => {
        if (child.type === 'code' && child.lang === 'dart' && child.meta?.trim().startsWith('ejercicio')) {
          const attrs = parseMeta(child.meta);
          if (!attrs.id) throw new Error(`Ejercicio sin id: ${child.meta}`);
          const attributes = [
            ...Object.entries(attrs).map(([name, value]) => ({ type: 'mdxJsxAttribute', name, value })),
            { type: 'mdxJsxAttribute', name: 'codigo', value: child.value ?? '' },
          ];
          return { type: 'mdxJsxFlowElement', name: 'Ejercicio', attributes, children: [] };
        }
        visit(child);
        return child;
      });
    };
    visit(tree);
  };
}
