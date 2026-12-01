import {
  Activity,
  BarChart3,
  BookOpen,
  Box,
  Brain,
  Cloud,
  Code,
  Code2,
  Compass,
  Cpu,
  CreditCard,
  Database,
  Gauge,
  GitBranch,
  HardDrive,
  HeartPulse,
  Layers,
  Network,
  Palette,
  RefreshCw,
  Server,
  Share2,
  Shield,
  ShieldCheck,
  Store,
  Terminal,
  Webhook,
  Workflow,
  Zap,
  type LucideProps,
} from "lucide-react";
import type { IconKey } from "@/data/portfolio";

const ICON_MAP: Record<IconKey, React.ComponentType<LucideProps>> = {
  cloud: Cloud,
  compass: Compass,
  terminal: Terminal,
  code2: Code2,
  database: Database,
  box: Box,
  layers: Layers,
  hardDrive: HardDrive,
  shield: Shield,
  zap: Zap,
  server: Server,
  share2: Share2,
  network: Network,
  cpu: Cpu,
  shieldCheck: ShieldCheck,
  gitBranch: GitBranch,
  workflow: Workflow,
  gauge: Gauge,
  webhook: Webhook,
  code: Code,
  creditCard: CreditCard,
  activity: Activity,
  palette: Palette,
  bookOpen: BookOpen,
  heartPulse: HeartPulse,
  brain: Brain,
  barChart3: BarChart3,
  store: Store,
  refreshCw: RefreshCw,
};

interface PortfolioIconProps extends LucideProps {
  name: IconKey;
}

export function PortfolioIcon({ name, ...props }: PortfolioIconProps) {
  const Icon = ICON_MAP[name];
  return <Icon {...props} />;
}
