import { ArrowLeftRight, Check, ChevronDown, ChevronLeft } from 'lucide-react'
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router'
import { sectionColors, textOutline } from '../lib/color'
import { initials } from '../lib/trades'

/**
 * "Recebes ⇄ dás" numa troca: o ícone de troca (o mesmo do separador Trocas) fica centrado na
 * linha do texto e com o tamanho da letra. Os leitores de ecrã ouvem "1 por 2".
 */
export function TradeCount({ get, give }: { get: number; give: number }) {
  return (
    <span className="inline-flex items-center gap-[.3em] whitespace-nowrap tabular-nums">
      <span aria-hidden="true">{get}</span>
      <ArrowLeftRight aria-hidden="true" className="size-[1em] shrink-0" strokeWidth={2.4} />
      <span aria-hidden="true">{give}</span>
      <span className="sr-only">
        {get} por {give}
      </span>
    </span>
  )
}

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

export type SelectOption = { value: string; label: string }

/**
 * Menu de escolha com o aspeto da app (em vez da lista nativa do browser), nos dois temas.
 * Segue o padrão "select-only combobox" da WAI-ARIA: o botão mantém o foco e a opção ativa é
 * anunciada com aria-activedescendant. Teclado: setas, Home/End, PgUp/PgDn, Enter/Espaço, Esc,
 * Tab (escolhe e sai) e escrever as primeiras letras para saltar para uma opção.
 * A lista abre por cima de tudo (portal, posição fixa), por baixo do botão ou por cima se não
 * houver espaço, para não ser cortada dentro de painéis com scroll.
 */
export function Select({
  value,
  onChange,
  options,
  className = '',
  wrapperClassName = '',
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': labelledBy,
}: {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  /** Altura e tamanho de letra do botão, como num campo de texto. */
  className?: string
  wrapperClassName?: string
  id?: string
  'aria-label'?: string
  'aria-labelledby'?: string
}) {
  const autoId = useId()
  const baseId = id ?? autoId
  const listId = `${baseId}-list`
  const optId = (i: number) => `${baseId}-opt-${i}`
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [pos, setPos] = useState<{
    left?: number
    right?: number
    width: number
    top?: number
    bottom?: number
    maxH: number
  } | null>(null)
  const button = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const typed = useRef({ text: '', at: 0 })
  const selectedIndex = options.findIndex((o) => o.value === value)
  const current = options[selectedIndex]

  const place = useCallback(() => {
    const b = button.current?.getBoundingClientRect()
    if (!b) return
    const gap = 6
    const margin = 12
    const below = window.innerHeight - b.bottom - gap - margin
    const above = b.top - gap - margin
    const want = Math.min(320, options.length * 44 + 10)
    // Botão do lado direito do ecrã: a lista alinha pela direita e cresce para a esquerda, para
    // opções mais largas que o botão não saírem do ecrã.
    const x =
      b.left + b.width / 2 > window.innerWidth / 2
        ? { right: Math.max(margin, window.innerWidth - b.right) }
        : { left: Math.max(margin, b.left) }
    if (below >= Math.min(want, 200) || below >= above) {
      setPos({ ...x, width: b.width, top: b.bottom + gap, maxH: Math.min(320, below) })
    } else {
      setPos({
        ...x,
        width: b.width,
        bottom: window.innerHeight - b.top + gap,
        maxH: Math.min(320, above),
      })
    }
  }, [options.length])

  const openList = (at = selectedIndex) => {
    setActive(Math.max(0, at))
    place()
    setOpen(true)
  }
  const close = (focus = true) => {
    setOpen(false)
    if (focus) button.current?.focus({ preventScroll: true })
  }
  const choose = (i: number) => {
    const o = options[i]
    if (o && o.value !== value) onChange(o.value)
    close()
  }

  // Fecha ao tocar fora; acompanha o botão se a página ou o painel fizerem scroll.
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (button.current?.contains(t) || list.current?.contains(t)) return
      close(false)
    }
    const onMove = (e: Event) => {
      if (list.current?.contains(e.target as Node)) return
      place()
    }
    document.addEventListener('pointerdown', onDown, true)
    window.addEventListener('scroll', onMove, true)
    window.addEventListener('resize', onMove)
    return () => {
      document.removeEventListener('pointerdown', onDown, true)
      window.removeEventListener('scroll', onMove, true)
      window.removeEventListener('resize', onMove)
    }
  }, [open, place])

  // Mantém a opção ativa à vista.
  useEffect(() => {
    if (!open) return
    list.current
      ?.querySelector<HTMLElement>(`[data-i="${active}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const last = options.length - 1
    const move = (i: number) => {
      e.preventDefault()
      if (!open) openList(i)
      else setActive(Math.max(0, Math.min(last, i)))
    }
    switch (e.key) {
      case 'ArrowDown':
        if (e.altKey) return move(open ? active : selectedIndex)
        return move(open ? active + 1 : selectedIndex)
      case 'ArrowUp':
        if (e.altKey && open) {
          e.preventDefault()
          return choose(active)
        }
        return move(open ? active - 1 : selectedIndex)
      case 'Home':
        return move(0)
      case 'End':
        return move(last)
      case 'PageDown':
        return move(open ? active + 10 : selectedIndex)
      case 'PageUp':
        return move(open ? active - 10 : selectedIndex)
      case 'Enter':
      case ' ':
        e.preventDefault()
        if (e.key === ' ' && typed.current.text && Date.now() - typed.current.at < 600) {
          return typeAhead(' ')
        }
        return open ? choose(active) : openList()
      case 'Escape':
        if (!open) return
        // Não deixa o Esc chegar ao painel (Sheet), que também fecharia.
        e.preventDefault()
        e.stopPropagation()
        return close()
      case 'Tab':
        if (open) choose(active)
        return
    }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault()
      typeAhead(e.key)
    }
  }

  // Escrever salta para a primeira opção que começa pelo texto escrito.
  const typeAhead = (ch: string) => {
    const now = Date.now()
    const t = typed.current
    t.text = now - t.at > 600 ? ch : t.text + ch
    t.at = now
    const q = t.text.toLocaleLowerCase('pt')
    const from = open ? active : Math.max(0, selectedIndex)
    const order = [...options.keys()].map(
      (k) => (from + (t.text.length === 1 ? 1 : 0) + k) % options.length,
    )
    const hit = order.find((i) => options[i].label.toLocaleLowerCase('pt').startsWith(q))
    if (hit === undefined) return
    if (open) setActive(hit)
    else if (options[hit].value !== value) onChange(options[hit].value)
  }

  return (
    <span className={`relative inline-flex min-w-0 ${wrapperClassName}`}>
      <button
        ref={button}
        type="button"
        id={baseId}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? optId(active) : undefined}
        aria-label={ariaLabel}
        aria-labelledby={labelledBy}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onKeyDown}
        className={`flex w-full min-w-0 items-center rounded border bg-s1 pr-10 pl-3 text-left text-tx outline-none focus-visible:border-pri ${open ? 'border-pri' : 'border-line'} ${className}`}
      >
        <span className="truncate">{current?.label ?? '—'}</span>
      </button>
      <ChevronDown
        size={18}
        aria-hidden
        className={`pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-tx2 transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
      />
      {open &&
        pos &&
        createPortal(
          <ul
            ref={list}
            id={listId}
            role="listbox"
            aria-label={ariaLabel}
            aria-labelledby={labelledBy}
            tabIndex={-1}
            style={{
              left: pos.left,
              right: pos.right,
              minWidth: pos.width,
              maxWidth: `calc(100vw - 24px)`,
              top: pos.top,
              bottom: pos.bottom,
              maxHeight: pos.maxH,
            }}
            className="fixed z-50 animate-[fade_.12s_ease-out] overflow-y-auto overscroll-contain rounded-lg border border-line bg-s1 p-1 text-[15px] text-tx shadow-[0_12px_32px_var(--color-toast-shadow)]"
            onMouseDown={(e) => e.preventDefault()}
          >
            {options.map((o, i) => {
              const sel = o.value === value
              return (
                <li
                  key={o.value}
                  id={optId(i)}
                  data-i={i}
                  role="option"
                  aria-selected={sel}
                  onPointerMove={() => setActive(i)}
                  onClick={() => choose(i)}
                  className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-[9px] px-3 py-2 ${sel ? 'font-semibold text-pri' : ''} ${i === active ? (sel ? 'bg-pri/15 ring-1 ring-pri/40 ring-inset' : 'bg-s3') : sel ? 'bg-pri/10' : ''}`}
                >
                  <span className="min-w-0 flex-1 truncate">{o.label}</span>
                  {sel && <Check size={16} aria-hidden className="shrink-0" />}
                </li>
              )
            })}
          </ul>,
          document.body,
        )}
    </span>
  )
}

/**
 * Avatar de uma pessoa em toda a app: a foto quando existe (data URL ou foto Google), senão as
 * iniciais do nome (ou do email, se ainda não há nome). Se a foto falhar a carregar, mostra as
 * iniciais. O tamanho e a letra vêm de className (ex.: "size-10 text-[16px]").
 */
export function Avatar({
  name,
  photo,
  className = 'size-10 text-[16px]',
}: {
  name: string
  photo?: string | null
  className?: string
}) {
  const [broken, setBroken] = useState<string | null>(null)
  return photo && broken !== photo ? (
    <img
      src={photo}
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setBroken(photo)}
      className={`shrink-0 rounded-full bg-s3 object-cover ${className}`}
    />
  ) : (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full bg-s3 font-d font-bold text-tx ${className}`}
    >
      {initials(name)}
    </span>
  )
}
