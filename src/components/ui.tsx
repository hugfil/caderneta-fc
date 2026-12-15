import { ChevronDown, ChevronLeft } from 'lucide-react'
import {
  useEffect,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react'
import { useNavigate } from 'react-router'
import { sectionColors, textOutline } from '../lib/color'

/** Barra de progresso. `type` usa a cor do tipo de cromo à volta (classe cfc-type). */
export function Bar({
  pct,
  tone = 'pri',
}: {
  pct: number
  tone?: 'pri' | 'gold' | 'amber' | 'type'
}) {
  const fill =
    tone === 'type'
      ? 'bg-[var(--type-ink)]'
      : tone === 'gold'
        ? 'bg-[linear-gradient(90deg,var(--color-gold2),var(--color-gold))]'
        : tone === 'amber'
          ? 'bg-amber'
          : 'bg-[linear-gradient(90deg,var(--color-pri),var(--color-pri2))]'
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-s3">
      <i className={`block h-full rounded-full ${fill}`} style={{ width: `${pct}%` }} />
    </div>
  )
}

type Tone = 'pri' | 'gold' | 'cyan' | 'red' | 'amber' | 'mute'
const badgeTone: Record<Tone, string> = {
  pri: 'bg-pri/12 text-pri',
  gold: 'bg-gold/14 text-gold',
  cyan: 'bg-cyan/14 text-cyan',
  red: 'bg-red/14 text-red',
  amber: 'bg-amber/14 text-amber',
  mute: 'bg-s2 text-tx2',
}

export function Badge({ tone = 'mute', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex h-[22px] shrink-0 items-center gap-1 rounded-full px-2 text-[11px] font-bold tracking-[.03em] uppercase ${badgeTone[tone]}`}
    >
      {children}
    </span>
  )
}

/** Barra de topo dos ecrãs sem barra inferior (admin, escolher caderneta). */
export function TopBar({
  title,
  subtitle,
  back = -1,
  onBack,
  right,
}: {
  title: ReactNode
  subtitle?: ReactNode
  back?: string | -1
  onBack?: () => void
  right?: ReactNode
}) {
  const navigate = useNavigate()
  const scrolled = useScrolled()
  // Fundo opaco a toda a largura (o texto não se vê por baixo) e uma linha só depois de descer.
  return (
    <header
      className={`sticky top-0 z-10 mb-2 flex min-h-14 items-center gap-2 pt-[env(safe-area-inset-top)] before:absolute before:inset-y-0 before:-inset-x-4 before:-z-10 before:bg-bg before:content-[''] after:absolute after:-inset-x-4 after:bottom-0 after:h-px after:bg-line after:transition-opacity after:content-[''] ${scrolled ? 'after:opacity-100' : 'after:opacity-0'}`}
    >
      <button
        type="button"
        aria-label="Voltar"
        onClick={() => (onBack ? onBack() : back === -1 ? navigate(-1) : navigate(back))}
        className="grid size-10 shrink-0 place-items-center rounded-full bg-s1 text-tx"
      >
        <ChevronLeft size={22} />
      </button>
      <div className="min-w-0 flex-1 text-center">
        <h1 className="truncate font-d text-[18px] leading-tight font-bold tracking-[.03em] uppercase">
          {title}
        </h1>
        {subtitle && <div className="truncate text-[12px]">{subtitle}</div>}
      </div>
      <div className="flex min-w-10 shrink-0 justify-end">{right}</div>
    </header>
  )
}

/** true quando a página já desceu (para a linha por baixo das barras fixas). */
function useScrolled() {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 4)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return scrolled
}

export function Field({
  label,
  hint,
  className = '',
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <span className="text-[11px] font-bold tracking-wider text-tx3 uppercase">{label}</span>
      <input
        className="h-12 w-full min-w-0 rounded border border-line bg-s1 px-3 text-[15px] text-tx outline-none placeholder:text-tx3 focus:border-pri"
        {...props}
      />
      {hint && <span className="text-[12px] text-tx3">{hint}</span>}
    </label>
  )
}

export function Banner({
  tone,
  icon,
  children,
  onClick,
}: {
  tone: 'info' | 'warn' | 'error' | 'ok'
  icon?: ReactNode
  children: ReactNode
  onClick?: () => void
}) {
  const styles = {
    info: 'border-cyan/30 bg-cyan/8 text-tx',
    warn: 'border-amber/35 bg-amber/10 text-tx',
    error: 'border-red/35 bg-red/10 text-tx',
    ok: 'border-pri/35 bg-pri/10 text-tx',
  }[tone]
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`flex w-full items-start gap-2.5 rounded border p-3 text-left text-[13px] ${styles}`}
    >
      {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
      <div className="min-w-0 flex-1">{children}</div>
    </Tag>
  )
}

/** Quadrado com a sigla/cor de uma secção ou caderneta (substitui o emblema). */
export function ClubBadge({
  label,
  color,
  color2,
  pattern,
  image,
  accent = false,
  fit = false,
  className = 'size-9 text-[13px]',
}: {
  /** Encolhe textos compridos (ex.: "26/27") para caberem no quadrado sem partir. */
  fit?: boolean
  label: ReactNode
  /** Logo (data URL): fica centrado por cima da cor e a sigla passa a só ser lida em voz alta. */
  image?: string | null
  /** Cor da secção (escolhida no editor); o texto ajusta-se para contrastar. */
  color?: string
  /** Segunda cor (clubes com duas cores) e como se divide: 'v' ou 'h'. */
  color2?: string
  pattern?: 'v' | 'h'
  /** Na cor de ação do tema (caderneta ativa ou publicada). */
  accent?: boolean
  className?: string
}) {
  // Com imagem, fica sempre sobre a placa clara (logos escuros leem-se no tema escuro).
  const c = color && !image ? sectionColors(color, color2, pattern) : null
  return (
    <span
      className={`relative grid shrink-0 place-items-center rounded-[10px] border font-d font-bold tracking-[.03em] ${accent ? 'border-transparent bg-pri text-on-pri' : 'border-line'} ${className}`}
      style={
        image
          ? {
              background: 'var(--color-plate)',
              borderColor: 'transparent',
              boxShadow: 'inset 0 0 0 1px var(--color-line)',
            }
          : c
            ? {
                // border-box: o gradiente cobre também a borda (transparente); com o
                // padding-box por omissão repetia-se e via-se a outra cor nas margens.
                background: `${c.background} no-repeat border-box`,
                color: c.fg,
                borderColor: 'transparent',
                // Contorno subtil por dentro: uma cor clara (ex.: branco) não desaparece no fundo.
                boxShadow: 'inset 0 0 0 1px var(--color-line)',
                textShadow: c.outline ? textOutline(c.outline) : undefined,
              }
            : undefined
      }
    >
      {image ? (
        <>
          <img
            src={image}
            alt=""
            className="absolute inset-[5%] size-[90%] object-contain"
            draggable={false}
          />
          <span className="sr-only">{label}</span>
        </>
      ) : fit && typeof label === 'string' && label.length > 3 ? (
        <span
          className="tracking-normal whitespace-nowrap"
          style={{ fontSize: label.length > 4 ? '0.72em' : '0.84em' }}
        >
          {label}
        </span>
      ) : (
        label
      )}
    </span>
  )
}

/** Ponto pequeno com a cor da secção (uma ou duas cores, partido a meio). */
export function SectionDot({
  color,
  color2,
  pattern,
  className = 'size-2',
}: {
  color: string
  color2?: string
  pattern?: 'v' | 'h'
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={`shrink-0 rounded-full ${className}`}
      style={{
        background: color2 ? sectionColors(color, color2, pattern).background : color,
        boxShadow: 'inset 0 0 0 1px var(--color-line)',
      }}
    />
  )
}

export function EmptyState({
  icon,
  title,
  children,
}: {
  icon: ReactNode
  title: string
  children?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-line bg-s1 px-6 py-10 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-s2 text-tx2">{icon}</span>
      <p className="font-d text-[20px] font-bold uppercase">{title}</p>
      {children && <div className="max-w-xs text-tx2">{children}</div>}
    </div>
  )
}

/** Anel de progresso (Início). */
export function ProgressRing({
  pct,
  size = 104,
  label = 'completa',
}: {
  pct: number
  size?: number
  label?: string
}) {
  const r = 44
  const c = 2 * Math.PI * r
  const done = pct >= 100
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${pct}% ${label}`}
    >
      <svg viewBox="0 0 104 104" className="size-full -rotate-90">
        <defs>
          <linearGradient id="ring-pri" x1="0" x2="1">
            <stop offset="0" stopColor="var(--color-pri)" />
            <stop offset="1" stopColor="var(--color-pri2)" />
          </linearGradient>
        </defs>
        <circle cx="52" cy="52" r={r} fill="none" strokeWidth="9" stroke="var(--color-s3)" />
        {pct > 0 && (
          <circle
            cx="52"
            cy="52"
            r={r}
            fill="none"
            strokeWidth="9"
            strokeLinecap="round"
            stroke={done ? 'var(--color-gold)' : 'url(#ring-pri)'}
            strokeDasharray={c}
            strokeDashoffset={c * (1 - Math.min(100, pct) / 100)}
            className="transition-[stroke-dashoffset] duration-500 motion-reduce:transition-none"
          />
        )}
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <b className={`font-d text-[30px] leading-none font-bold ${done ? 'text-gold' : ''}`}>
          {pct}%
        </b>
        <small className="text-[11px] font-semibold text-tx2">{label}</small>
      </div>
    </div>
  )
}

/**
 * Menu de escolha (<select>) com a seta da app: a seta nativa sai e o chevron fica a 12 px da
 * borda direita, com espaço reservado para o texto não passar por baixo. Altura, cor e borda
 * vêm de className, como num campo de texto.
 */
export function Select({
  className = '',
  wrapperClassName = '',
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { wrapperClassName?: string }) {
  return (
    <span className={`relative inline-flex min-w-0 ${wrapperClassName}`}>
      <select
        {...props}
        className={`w-full min-w-0 appearance-none rounded border border-line bg-s1 pr-10 pl-3 text-tx outline-none focus:border-pri ${className}`}
      >
        {children}
      </select>
      <ChevronDown
        size={18}
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-tx2"
      />
    </span>
  )
}
