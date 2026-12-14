import { Component, Suspense, type ComponentType, type ReactNode } from 'react';
import { Loader2, TriangleAlert } from 'lucide-react';

/**
 * Lesson bodies are loaded on demand (one chunk per lesson), so the page needs
 * a loading state and an error state for when the chunk cannot be fetched.
 */
export function LessonBody({ Body }: { Body: ComponentType }) {
  return (
    <LoadError>
      <Suspense
        fallback={
          <p className="not-prose flex items-center gap-2 text-sm text-soft" role="status">
            <Loader2 className="size-4 animate-spin" aria-hidden /> Cargando la lección…
          </p>
        }
      >
        <Body />
      </Suspense>
    </LoadError>
  );
}

class LoadError extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="not-prose rounded-md border border-line bg-raised p-4 text-sm" role="alert">
        <p className="flex items-center gap-2 font-medium text-err">
          <TriangleAlert className="size-4" aria-hidden /> No se pudo cargar la lección.
        </p>
        <p className="mt-1 text-soft">
          Revisa que <code className="font-mono text-ink">pnpm dev</code> siga corriendo y recarga la página.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-3 inline-flex h-9 items-center rounded-sm border border-line px-3 text-ink hover:bg-paper"
        >
          Recargar
        </button>
      </div>
    );
  }
}
