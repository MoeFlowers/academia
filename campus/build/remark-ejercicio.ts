/**
 * Turns
 *
 *   ```dart ejercicio id="m1-l1-a" esperado="Hola"
 *   void main() {}
 *   ```
 *   ```dart solucion para="m1-l1-a"
 *   void main() { print('Hola'); }
 *   ```
 *
 * into <Ejercicio id="m1-l1-a" esperado="Hola" codigo="..." solucion="..." />.
 * Writing exercises as fences keeps Dart's `${}` interpolation safe from
 * JavaScript template literals, and the solution fence lets a script run
 * every solution against `esperado` (runner/scripts/check-ejercicios.ts).
 */
interface Attr {
  type: 'mdxJsxAttribute';
  name: string;
  value: string;
}

interface Node {
  type: string;
  lang?: string | null;
  meta?: string | null;
  value?: string;
  name?: string;
  attributes?: Attr[];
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

/**
 * `dart` exercises run with `dart run`; `flutter` exercises are widget code checked by a
 * hidden `dart prueba` test file through `flutter test`.
 */
const isFence = (node: Node, kind: 'ejercicio' | 'solucion' | 'prueba') =>
  node.type === 'code' &&
  (node.lang === 'dart' || (node.lang === 'flutter' && kind !== 'prueba')) &&
  Boolean(node.meta?.trim().startsWith(kind));

export function remarkEjercicio() {
  return (tree: Node) => {
    const exercises = new Map<string, Node>();

    const visit = (node: Node) => {
      if (!node.children) return;
      const out: Node[] = [];
      for (const child of node.children) {
        if (isFence(child, 'ejercicio')) {
          const attrs = parseMeta(child.meta!);
          if (!attrs.id) throw new Error(`Ejercicio sin id: ${child.meta}`);
          if (exercises.has(attrs.id)) throw new Error(`Ejercicio con id repetido: ${attrs.id}`);
          const el: Node = {
            type: 'mdxJsxFlowElement',
            name: 'Ejercicio',
            attributes: [
              ...Object.entries(attrs).map(([name, value]): Attr => ({ type: 'mdxJsxAttribute', name, value })),
              { type: 'mdxJsxAttribute', name: 'codigo', value: child.value ?? '' },
              { type: 'mdxJsxAttribute', name: 'tipo', value: child.lang === 'flutter' ? 'flutter' : 'dart' },
            ],
            children: [],
          };
          exercises.set(attrs.id, el);
          out.push(el);
        } else if (isFence(child, 'solucion') || isFence(child, 'prueba')) {
          const kind = child.meta!.trim().startsWith('prueba') ? 'prueba' : 'solucion';
          const { para } = parseMeta(child.meta!);
          const target = para ? exercises.get(para) : undefined;
          if (!target) throw new Error(`Bloque ${kind} para un ejercicio que no existe antes: ${para ?? '(sin para)'}`);
          target.attributes!.push({ type: 'mdxJsxAttribute', name: kind, value: child.value ?? '' });
        } else {
          visit(child);
          out.push(child);
        }
      }
      node.children = out;
    };
    visit(tree);
  };
}
