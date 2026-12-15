import {
  ArrowLeftRight,
  Award,
  ChartPie,
  CircleDotDashed,
  Clover,
  Flag,
  Gem,
  Gift,
  Handshake,
  Medal,
  PackageOpen,
  Repeat,
  Sparkles,
  Sticker,
  Timer,
  TrendingUp,
  Trophy,
  type LucideIcon,
} from 'lucide-react'
import type { Achievement, AchievementGroup, AchievementIcon } from '../lib/stats'
import { TypeIcon } from './TypeIcon'
import { ClubBadge } from './ui'

const ICONS: Record<Exclude<AchievementIcon, 'club' | 'type'>, LucideIcon> = {
  sticker: Sticker,
  flag: Flag,
  quarter: ChartPie,
  half: CircleDotDashed,
  trending: TrendingUp,
  timer: Timer,
  trophy: Trophy,
  medal: Medal,
  shields: Award,
  gem: Gem,
  pack: PackageOpen,
  clover: Clover,
  repeat: Repeat,
  sparkles: Sparkles,
  handshake: Handshake,
  swap: ArrowLeftRight,
  gift: Gift,
}

const GROUP_COLOR: Record<AchievementGroup, string> = {
  progress: 'var(--color-gold)',
  clubs: 'var(--color-gold)',
  specials: 'var(--color-cyan)',
  packs: 'var(--color-pri)',
  luck: 'var(--color-pri)',
  trades: 'var(--color-amber)',
}

/** Cor do crachá: a do clube, a do tipo de cromo ou a do grupo. */
function achievementColor(a: Achievement) {
  return a.section?.color ?? a.type?.color ?? GROUP_COLOR[a.group]
}

/**
 * Crachá redondo de uma conquista. Feita: a cores, com brilho. Por fazer: cinzento, com um anel
 * à volta que mostra o progresso. Os clubes usam o próprio emblema (ou as cores da secção).
 */
export function AchievementBadge({ a, size = 'md' }: { a: Achievement; size?: 'md' | 'lg' }) {
  const px = size === 'lg' ? 96 : 68
  const inset = a.done ? 0 : 7
  const icon = size === 'lg' ? 40 : 28
  const color = achievementColor(a)
  const r = px / 2 - 2.5
  const len = 2 * Math.PI * r
  const pct = a.total ? Math.min(1, a.have / a.total) : 0

  let glyph
  if (a.icon === 'club' && a.section) {
    const s = a.section
    glyph = (
      <ClubBadge
        label={s.id}
        image={s.logo}
        color={s.color}
        color2={s.color2}
        pattern={s.pattern}
        fit
        className={`${size === 'lg' ? 'size-14 text-[16px]' : 'size-10 text-[12px]'} rounded-full! ${a.done ? '' : 'opacity-60 grayscale'}`}
      />
    )
  } else if (a.icon === 'type') {
    glyph = (
      <TypeIcon icon={a.type?.icon} size={icon} style={{ color: a.done ? color : undefined }} />
    )
  } else {
    const Icon = ICONS[a.icon as keyof typeof ICONS] ?? Trophy
    glyph = <Icon aria-hidden size={icon} style={{ color: a.done ? color : undefined }} />
  }

  return (
    <span className="relative block shrink-0" style={{ width: px, height: px }} aria-hidden>
      {!a.done && (
        <svg width={px} height={px} className="absolute inset-0 -rotate-90">
          <circle cx={px / 2} cy={px / 2} r={r} fill="none" strokeWidth={4} className="stroke-s3" />
          {pct > 0 && (
            <circle
              cx={px / 2}
              cy={px / 2}
              r={r}
              fill="none"
              strokeWidth={4}
              strokeLinecap="round"
              stroke={color}
              strokeDasharray={`${len * pct} ${len}`}
            />
          )}
        </svg>
      )}
      <span
        className={`absolute grid place-items-center rounded-full ${a.done ? '' : 'border border-line bg-s2 text-tx3'}`}
        style={
          a.done
            ? {
                inset,
                border: `2px solid ${color}`,
                background: `radial-gradient(circle at 35% 30%, color-mix(in srgb, ${color} 38%, var(--color-s2)), color-mix(in srgb, ${color} 12%, var(--color-s1)))`,
                boxShadow: `0 0 18px -5px ${color}`,
              }
            : { inset }
        }
      >
        {glyph}
        {a.mark && (
          <b
            className={`absolute right-[14%] bottom-[10%] rounded-[6px] px-1 font-d text-[12px] leading-[16px] font-bold ${a.done ? '' : 'bg-s3 text-tx2'}`}
            style={a.done ? { background: color, color: 'var(--color-bg)' } : undefined}
          >
            {a.mark}
          </b>
        )}
      </span>
    </span>
  )
}
