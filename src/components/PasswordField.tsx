import { Check, Eye, EyeOff, X } from 'lucide-react'
import { useId, useState, type InputHTMLAttributes } from 'react'
import { passwordRules, passwordStrength, STRENGTH_LABEL, type Strength } from '../lib/password'

const STRENGTH_TONE: Record<Strength, { bar: string; text: string }> = {
  0: { bar: 'bg-red', text: 'text-red' },
  1: { bar: 'bg-red', text: 'text-red' },
  2: { bar: 'bg-amber', text: 'text-amber' },
  3: { bar: 'bg-pri', text: 'text-pri' },
  4: { bar: 'bg-pri', text: 'text-pri' },
}

/**
 * Campo de palavra-passe com botão para mostrar. Com `rules`, mostra as regras (cumpridas ou
 * não) e um indicador de força por baixo, para criar ou mudar a palavra-passe.
 */
export function PasswordField({
  label,
  value,
  rules = false,
  personal = [],
  className = '',
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value'> & {
  label: string
  value: string
  rules?: boolean
  /** Email e nome: a força baixa se a palavra-passe os usar. */
  personal?: string[]
}) {
  const id = useId()
  const [show, setShow] = useState(false)
  const list = passwordRules(value)
  const strength = passwordStrength(value, personal)
  const tone = STRENGTH_TONE[strength]
  // Com texto escrito há sempre pelo menos um traço (vermelho), para se ver que mexeu.
  const filled = value ? Math.max(strength, 1) : 0

  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-[11px] font-bold tracking-wider text-tx3 uppercase">
        {label}
      </label>
      <span className="flex h-12 items-center rounded border border-line bg-s1 focus-within:border-pri">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          aria-describedby={rules ? `${id}-rules ${id}-strength` : undefined}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="h-full w-full min-w-0 bg-transparent px-3 text-[15px] text-tx outline-none placeholder:text-tx3"
          {...props}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Esconder palavra-passe' : 'Mostrar palavra-passe'}
          aria-pressed={show}
          className="grid size-11 shrink-0 place-items-center text-tx2"
        >
          {show ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
        </button>
      </span>

      {rules && (
        <>
          <div className="mt-0.5 flex items-center gap-2" id={`${id}-strength`}>
            <span className="flex flex-1 gap-1" aria-hidden>
              {[1, 2, 3, 4].map((i) => (
                <i
                  key={i}
                  className={`h-1.5 flex-1 rounded-full ${filled >= i ? tone.bar : 'bg-s3'}`}
                />
              ))}
            </span>
            <span
              className={`w-[84px] text-right text-[12px] font-bold ${value ? tone.text : 'text-tx3'}`}
            >
              <span className="sr-only">Força: </span>
              {value ? STRENGTH_LABEL[strength] : 'Força'}
            </span>
          </div>
          <ul id={`${id}-rules`} className="flex flex-col gap-1 text-[12px]">
            {list.map((r) => (
              <li
                key={r.id}
                className={`flex items-center gap-1.5 ${r.ok ? 'text-tx' : 'text-tx2'}`}
              >
                {r.ok ? (
                  <Check size={14} className="shrink-0 text-pri" aria-hidden />
                ) : (
                  <X size={14} className="shrink-0 text-tx3" aria-hidden />
                )}
                <span className="sr-only">{r.ok ? 'Cumprido: ' : 'Em falta: '}</span>
                {r.label}
              </li>
            ))}
            <li className="text-tx3">Dica: uma frase curta com um número é fácil de lembrar.</li>
          </ul>
        </>
      )}
    </div>
  )
}
