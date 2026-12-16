import type { LucideProps } from 'lucide-react'

/**
 * Caneca de cerveja cheia, com espuma e bolhas (opção B escolhida pelo Hugo a 16 dez).
 * Mesmo traço dos ícones Lucide (24 px, linha 2, pontas redondas), para ficar ao lado deles.
 * A cerveja usa o token âmbar a 35 % e a espuma a superfície do cartão, nos dois temas.
 */
export function BeerIcon({ size = 24, className, strokeWidth = 2, ...rest }: LucideProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...rest}
    >
      <path
        d="M5.5 11.5h11v8.5a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2z"
        fill="var(--color-amber)"
        fillOpacity={0.35}
        stroke="none"
      />
      <path d="M17 10h1.5a2.5 2.5 0 0 1 2.5 2.5v2a2.5 2.5 0 0 1-2.5 2.5H17" />
      <path d="M5 8v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8" />
      <path
        d="M4 8.5a2.6 2.6 0 0 1 1.3-4.8 3.3 3.3 0 0 1 6-1 3 3 0 0 1 5.2 1.2A2.4 2.4 0 0 1 18 8.5z"
        fill="var(--color-s1)"
      />
      <circle cx="9" cy="15" r=".9" fill="currentColor" stroke="none" />
      <circle cx="12.5" cy="17.5" r=".9" fill="currentColor" stroke="none" />
      <circle cx="11" cy="13.5" r=".9" fill="currentColor" stroke="none" />
    </svg>
  )
}
