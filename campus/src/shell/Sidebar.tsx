import { NavLink } from 'react-router';
import { FlaskConical, House, Layers, ListTree, PanelLeftClose, PanelLeftOpen, Settings2, type LucideIcon } from 'lucide-react';
import { rutas } from '@/content';
import { useRunnerHealth } from '@/lib/runner';
import { useSync } from '@/progress/store';
import { cn } from '@/lib/cn';
import { useDueCount } from '@/progress/useDue';

interface Item {
  to: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle?: () => void }) {
  const due = useDueCount();
  const items: Item[] = [
    { to: '/', label: 'Inicio', icon: House },
    ...rutas.map((r) => ({ to: r.url, label: r.titulo, icon: ListTree })),
    { to: '/repaso', label: 'Repaso', icon: Layers, badge: due || undefined },
    { to: '/laboratorios', label: 'Laboratorios', icon: FlaskConical },
    { to: '/ajustes', label: 'Ajustes', icon: Settings2 },
  ];

  return (
    <nav className="flex h-full flex-col" aria-label="Principal">
      <div className={cn('flex h-16 items-center', collapsed ? 'justify-center' : 'px-5')}>
        {collapsed ? (
          <span className="font-semibold" aria-label="Academia">
            A
          </span>
        ) : (
          <span className="text-[1.05rem] font-semibold tracking-tight">Academia</span>
        )}
      </div>

      <ul className={cn('flex-1 space-y-0.5', collapsed ? 'px-2' : 'px-3')}>
        {items.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.to === '/'}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                cn(
                  'group relative flex h-11 items-center gap-3 rounded-sm text-[0.9375rem] transition-colors',
                  collapsed ? 'justify-center' : 'px-3',
                  isActive ? 'bg-accent-wash font-medium text-ink' : 'text-soft hover:bg-raised hover:text-ink',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-accent" aria-hidden />}
                  <item.icon className={cn('size-[18px] shrink-0', isActive && 'text-accent')} aria-hidden />
                  {collapsed ? <span className="sr-only">{item.label}</span> : <span className="truncate">{item.label}</span>}
                  {item.badge !== undefined && (
                    <span
                      className={cn(
                        'font-mono text-xs tabular-nums',
                        collapsed ? 'absolute right-1 top-1 rounded-sm bg-accent px-1 text-accent-ink' : 'ml-auto text-soft',
                      )}
                      aria-label={`${item.badge} tarjetas para hoy`}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>

      <RunnerStatus collapsed={collapsed} />

      {onToggle && (
        <button
          type="button"
          onClick={onToggle}
          className={cn(
            'm-3 flex h-10 items-center gap-3 rounded-sm text-sm text-soft hover:bg-raised hover:text-ink',
            collapsed ? 'justify-center' : 'px-3',
          )}
          aria-label={collapsed ? 'Expandir barra lateral' : 'Plegar barra lateral'}
        >
          {collapsed ? <PanelLeftOpen className="size-[18px]" aria-hidden /> : <PanelLeftClose className="size-[18px]" aria-hidden />}
          {!collapsed && <span>Plegar</span>}
        </button>
      )}
    </nav>
  );
}

/** Real state: the dot reflects whether code can run and progress is saved to disk. */
function RunnerStatus({ collapsed }: { collapsed: boolean }) {
  const health = useRunnerHealth();
  const sync = useSync();
  const up = health.state === 'listo';
  const label =
    health.state === 'comprobando'
      ? 'Buscando el runner'
      : up
        ? `Runner listo, Dart ${health.dart}`
        : 'Runner apagado';
  const detail = up ? (sync === 'runner' ? 'Progreso guardado en data/' : 'Sincronizando progreso') : 'Ejecuta pnpm dev para correr código';

  return (
    <div className={cn('border-t border-line py-3 text-xs', collapsed ? 'flex justify-center' : 'px-5')} role="status">
      <div className="flex items-center gap-2" title={collapsed ? `${label}. ${detail}` : undefined}>
        <span className={cn('size-2 shrink-0 rounded-full', up ? 'bg-ok' : health.state === 'apagado' ? 'bg-err' : 'bg-line')} aria-hidden />
        {collapsed ? <span className="sr-only">{label}</span> : <span className="text-ink">{label}</span>}
      </div>
      {!collapsed && <p className="mt-1 pl-4 text-soft">{detail}</p>}
    </div>
  );
}
