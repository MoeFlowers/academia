import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { MDXProvider } from '@mdx-js/react';
import { Sidebar } from './Sidebar';
import { mdxComponents } from '@/mdx/components';

const COLLAPSE_KEY = 'academia.sidebar.collapsed';

export function AppShell() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  const reduce = useReducedMotion();
  const mainRef = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
  }, [collapsed]);

  // New page: close the drawer, go to top, move focus to content for screen readers.
  useEffect(() => {
    setDrawerOpen(false);
    window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        menuButton.current?.focus();
        return;
      }
      // Keep Tab inside the open drawer (it is a modal dialog).
      if (e.key === 'Tab') {
        const drawer = document.getElementById('drawer');
        const focusables = drawer?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
        if (!focusables?.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-sm focus:bg-accent focus:px-3 focus:py-2 focus:text-accent-ink"
      >
        Saltar al contenido
      </a>

      {/* Desktop sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden border-r border-line bg-paper transition-[width] duration-200 lg:block ${collapsed ? 'w-16' : 'w-64'}`}
      >
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-paper px-3 lg:hidden">
        <button
          ref={menuButton}
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="grid size-11 place-items-center rounded-sm text-ink hover:bg-raised"
          aria-label="Abrir menú"
          aria-expanded={drawerOpen}
          aria-controls="drawer"
        >
          <Menu className="size-5" aria-hidden />
        </button>
        <span className="font-semibold">Academia</span>
      </header>

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-black/40 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              aria-hidden
            />
            <motion.aside
              id="drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Menú"
              className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-line bg-paper shadow-xl lg:hidden"
              initial={reduce ? false : { x: '-100%' }}
              animate={{ x: 0 }}
              exit={reduce ? { opacity: 0 } : { x: '-100%' }}
              transition={{ type: 'tween', duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="absolute right-2 top-2 grid size-11 place-items-center rounded-sm text-soft hover:bg-raised hover:text-ink"
                aria-label="Cerrar menú"
                autoFocus
              >
                <X className="size-5" aria-hidden />
              </button>
              <Sidebar collapsed={false} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <main
        id="contenido"
        ref={mainRef}
        tabIndex={-1}
        className={`outline-none transition-[padding] duration-200 ${collapsed ? 'lg:pl-16' : 'lg:pl-64'}`}
      >
        <MDXProvider components={mdxComponents}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              initial={reduce ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </MDXProvider>
      </main>
    </div>
  );
}
