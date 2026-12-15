import type { ButtonHTMLAttributes } from 'react'

type Variant = 'pri' | 'sec' | 'ghost' | 'danger'

const styles: Record<Variant, string> = {
  pri: 'bg-pri text-on-pri shadow-[0_6px_16px_-8px_var(--color-glow)]',
  sec: 'bg-s2 text-tx border border-line',
  ghost: 'text-tx2',
  danger: 'bg-red/15 text-red border border-red/35',
}

export function Button({
  variant = 'sec',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`flex h-12 w-full items-center justify-center gap-2 rounded px-4 text-[15px] font-bold transition-transform active:scale-[.98] disabled:border-transparent disabled:bg-s2 disabled:text-tx3 disabled:shadow-none ${styles[variant]} ${className}`}
      {...props}
    />
  )
}
