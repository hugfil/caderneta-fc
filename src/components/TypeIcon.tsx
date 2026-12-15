import {
  Crown,
  Flame,
  Gem,
  RefreshCw,
  Shield,
  Snowflake,
  Sprout,
  Star,
  Trophy,
  User,
  WandSparkles,
  Zap,
  type LucideIcon,
  type LucideProps,
} from 'lucide-react'
import type { TypeIconName } from '../lib/album'

const ICONS: Record<TypeIconName, LucideIcon> = {
  shield: Shield,
  user: User,
  refresh: RefreshCw,
  crown: Crown,
  star: Star,
  zap: Zap,
  wand: WandSparkles,
  sprout: Sprout,
  snowflake: Snowflake,
  flame: Flame,
  trophy: Trophy,
  gem: Gem,
}

/** Ícone de um tipo de cromo (estrela quando o tipo não tem ícone). */
export function TypeIcon({ icon, ...props }: { icon?: TypeIconName } & LucideProps) {
  const Icon = ICONS[icon ?? 'star'] ?? Star
  return <Icon aria-hidden {...props} />
}
