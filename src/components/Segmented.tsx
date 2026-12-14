import type { ReactNode } from 'react'

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className = '',
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: ReactNode; count?: number }[]
  className?: string
}) {
  return (
    <div role="tablist" className={`flex gap-1 rounded border border-line bg-s1 p-1 ${className}`}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`flex h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[9px] px-1.5 text-[13px] font-semibold ${value === o.value ? 'bg-pri/15 text-pri ring-1 ring-pri/40 ring-inset' : 'text-tx2 hover:text-tx'}`}
        >
          <span className="truncate">{o.label}</span>
          {o.count !== undefined && (
            <span
              className={`rounded-full px-1.5 text-[11px] ${value === o.value ? 'bg-pri/15 text-pri' : 'bg-s2 text-tx2'}`}
            >
              {o.count}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}
