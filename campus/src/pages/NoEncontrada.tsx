import { Link } from 'react-router';

export function NoEncontrada() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-20">
      <p className="font-mono text-sm text-soft">404</p>
      <h1 className="mt-2 text-2xl font-semibold">Esta página no existe</h1>
      <p className="mt-2 text-soft">Puede que la lección haya cambiado de nombre. Búscala desde la Ruta.</p>
      <Link to="/" className="mt-6 inline-flex h-11 items-center rounded-sm border border-line px-4 hover:bg-raised">
        Volver al inicio
      </Link>
    </div>
  );
}
