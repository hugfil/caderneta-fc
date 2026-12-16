import type { LucideProps } from 'lucide-react'

/**
 * Chávena de café cheia, com vapor e pires ("Paga-me um café"; opção escolhida a 16 dez).
 * Mesmo traço dos ícones Lucide (24 px, linha 2, pontas redondas), para ficar ao lado deles.
 * O café usa o token âmbar a 35 %, nos dois temas.
 */
export function CoffeeIcon({ size = 24, className, strokeWidth = 2, ...rest }: LucideProps) {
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
        d="M3.5 9h13v4a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z"
        fill="var(--color-amber)"
        fillOpacity={0.35}
      />
      <path d="M16.5 10h1.25a2.75 2.75 0 0 1 0 5.5H16" />
      <path d="M2.5 22h16" />
      <path d="M8 2c-1 1 1 2.2 0 4" />
      <path d="M12 2c-1 1 1 2.2 0 4" />
    </svg>
  )
}
