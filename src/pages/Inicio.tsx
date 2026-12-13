import { BookOpen } from 'lucide-react'
import { Link } from 'react-router'
import { useAuth } from '../auth/context'
import { Bar } from '../components/ui'
import { useUserData } from '../data/context'
import { progress } from '../lib/album'

export function Inicio() {
  const { user } = useAuth()
  const { album, collection, loading } = useUserData()
  const first = user?.displayName?.split(' ')[0]
  const title = first ? `Olá, ${first}` : 'Início'

  if (loading) return <div className="h-40 animate-pulse rounded-lg bg-s1" />

  if (!album) {
    return (
      <section className="flex flex-col gap-4">
        <h1 className="font-d text-[32px] leading-none font-bold uppercase">{title}</h1>
        <div className="flex flex-col items-center gap-3 rounded-lg border border-line bg-s1 px-6 py-10 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-s2 text-tx2">
            <BookOpen size={26} />
          </span>
          <p className="max-w-xs text-tx2">Escolhe a caderneta que estás a fazer para começar.</p>
          <Link
            to="/cadernetas"
            className="inline-flex h-12 items-center rounded bg-pri px-5 font-bold text-on-pri"
          >
            Escolher caderneta
          </Link>
        </div>
      </section>
    )
  }

  const counts = collection?.counts ?? {}
  const p = progress(album.stickers, counts)
  const specials = progress(
    album.stickers.filter((s) => s.type),
    counts,
  )

  return (
    <section className="flex flex-col gap-4">
      <h1 className="font-d text-[32px] leading-none font-bold uppercase">{title}</h1>
      <Link to="/caderneta" className="rounded-lg border border-line bg-s1 p-4">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-tx3 uppercase">{album.name}</p>
            <p className="font-d text-[44px] leading-none font-bold">
              {p.have}
              <span className="text-[26px] text-tx3"> / {p.total}</span>
            </p>
          </div>
          <span className="font-d text-[32px] font-bold text-pri">{p.pct}%</span>
        </div>
        <div className="mt-3">
          <Bar pct={p.pct} />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <Stat value={p.missing} label="Em falta" />
          <Stat value={p.dups} label="Repetidos" className="text-cyan" />
          <Stat
            value={`${specials.have}/${specials.total}`}
            label="Especiais"
            className="text-gold"
          />
        </div>
      </Link>
      <p className="text-center text-[12px] text-tx3">
        Progresso por clube, top repetidos e últimas saquetas chegam na Fase 3.
      </p>
    </section>
  )
}

function Stat({
  value,
  label,
  className = '',
}: {
  value: number | string
  label: string
  className?: string
}) {
  return (
    <div className="rounded border border-line bg-s2 py-2.5">
      <p className={`font-d text-[24px] leading-none font-bold ${className}`}>{value}</p>
      <p className="mt-1 text-[11px] font-bold tracking-wider text-tx3 uppercase">{label}</p>
    </div>
  )
}
