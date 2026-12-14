import {
  Boxes,
  Braces,
  Database,
  FlaskConical,
  Gauge,
  GitFork,
  Layers3,
  LayoutTemplate,
  MonitorSmartphone,
  Navigation,
  Rocket,
  Shapes,
  Timer,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

/** modulo.json names its icon; each one names what the module is about. */
const icons: Record<string, LucideIcon> = {
  wrench: Wrench,
  braces: Braces,
  shapes: Shapes,
  timer: Timer,
  layout: LayoutTemplate,
  navigation: Navigation,
  layers: Layers3,
  'git-fork': GitFork,
  database: Database,
  devices: MonitorSmartphone,
  flask: FlaskConical,
  gauge: Gauge,
  rocket: Rocket,
};

export function ModuloIcon({ name, className }: { name: string; className?: string }) {
  const Icon = icons[name] ?? Boxes;
  return <Icon className={className} aria-hidden />;
}
