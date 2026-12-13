import { BookOpen, CloudOff, History, Plus, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/context'
import { Button } from '../components/Button'
import { Sheet } from '../components/Sheet'
import { Toast } from '../components/Toast'
import { Bar } from '../components/ui'
import { useUserData, type Pack } from '../data/context'
import { progress } from '../lib/album'
import { packWhen } from '../lib/pack'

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
      <Link
        to="/registo"
        className="flex h-12 items-center justify-center gap-2 rounded bg-pri px-4 text-[15px] font-bold text-on-pri shadow-[0_8px_24px_-6px_rgba(0,245,155,.5)] transition-transform active:scale-[.98]"
      >
        <Plus size={20} strokeWidth={2.6} />
        Registar saqueta
      </Link>
      <UltimasSaquetas />
      <p className="text-center text-[12px] text-tx3">
        Progresso por clube, top repetidos e histórico completo chegam na Fase 3.
      </p>
    </section>
  )
}

function UltimasSaquetas() {
  const { recentPacks, undoPack } = useUserData()
  const [confirm, setConfirm] = useState<Pack | null>(null)
  const [undone, setUndone] = useState(0)

  if (recentPacks.length === 0) return null

  const undo = (p: Pack) => {
    undoPack(p)
    setConfirm(null)
    setUndone((x) => x + 1)
  }

  return (
    <div>
      <h2 className="mt-2 mb-2 font-d text-[18px] font-bold tracking-[.03em] uppercase">
        Últimas saquetas
      </h2>
      <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-s1">
        {recentPacks.map((p) => (
          <li key={p.id} className="flex items-center gap-3 py-2.5 pr-1.5 pl-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-s2 text-tx2">
              <History size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">
                {packWhen(p.createdAt)} · {p.numbers.length}{' '}
                {p.numbers.length === 1 ? 'cromo' : 'cromos'}
              </p>
              <p className="truncate text-[12px] text-tx2">
                {[
                  p.new > 0 && (
                    <span key="n" className="text-pri">
                      {p.new} {p.new === 1 ? 'novo' : 'novos'}
                    </span>
                  ),
                  p.dup > 0 && (
                    <span key="d" className="text-cyan">
                      {p.dup} {p.dup === 1 ? 'repetido' : 'repetidos'}
                    </span>
                  ),
                  p.special > 0 && (
                    <span key="s" className="text-gold">
                      {p.special} {p.special === 1 ? 'especial' : 'especiais'}
                    </span>
                  ),
                ]
                  .filter(Boolean)
                  .flatMap((el, i) => (i ? [' · ', el] : [el]))}
                {p.pending && (
                  <span className="ml-1.5 inline-flex items-center gap-1 text-amber">
                    <CloudOff size={12} /> por sincronizar
                  </span>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                p.createdAt.toDateString() === new Date().toDateString() ? undo(p) : setConfirm(p)
              }
              className="flex h-11 shrink-0 items-center gap-1.5 rounded px-2.5 text-[13px] font-bold text-tx2"
            >
              <Undo2 size={16} />
              Desfazer
            </button>
          </li>
        ))}
      </ul>

      <Sheet
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={
          confirm
            ? `Desfazer a saqueta de ${packWhen(confirm.createdAt).split(',')[0].toLowerCase()}?`
            : ''
        }
      >
        {confirm && (
          <>
            <p className="mb-4 text-tx2">
              Os {confirm.numbers.length} cromos desta saqueta saem da caderneta (
              {confirm.numbers.map((n) => `#${n}`).join(', ')}).
            </p>
            <div className="flex gap-2">
              <Button onClick={() => setConfirm(null)}>Cancelar</Button>
              <Button variant="danger" onClick={() => undo(confirm)}>
                Desfazer
              </Button>
            </div>
          </>
        )}
      </Sheet>

      {undone > 0 && (
        <Toast key={undone} title="Saqueta desfeita" duration={3000} onClose={() => setUndone(0)} />
      )}
    </div>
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
