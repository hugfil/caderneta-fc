import { BookOpen } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ExportList } from '../components/ExportList'
import { Segmented } from '../components/Segmented'
import { Propostas } from '../components/trocas/Propostas'
import { Sugestoes } from '../components/trocas/Sugestoes'
import { EmptyState } from '../components/ui'
import { useUserData } from '../data/context'
import { useTrades } from '../data/tradesContext'
import { topDups } from '../lib/stats'

type Tab = 'sugestoes' | 'propostas' | 'lista'

/** Trocas: Sugestões / Propostas / A minha lista (Fase 4). O separador fica no endereço (?tab=). */
export function Trocas() {
  const { album, loading } = useUserData()
  const { needsMeCount } = useTrades()
  const [params, setParams] = useSearchParams()
  const raw = params.get('tab')
  const tab: Tab = raw === 'propostas' || raw === 'lista' ? raw : 'sugestoes'
  const setTab = (t: Tab) => setParams(t === 'sugestoes' ? {} : { tab: t }, { replace: true })

  if (loading) return <div className="h-40 animate-pulse rounded-lg bg-s1" />

  return (
    <section className="flex flex-col gap-3 md:max-w-2xl">
      <h1 className="font-d text-[32px] leading-none font-bold uppercase">Trocas</h1>
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: 'sugestoes', label: 'Sugestões' },
          {
            value: 'propostas',
            label: 'Propostas',
            count: needsMeCount > 0 ? needsMeCount : undefined,
          },
          { value: 'lista', label: 'A minha lista' },
        ]}
      />
      {tab === 'propostas' ? (
        <Propostas />
      ) : !album ? (
        <EmptyState icon={<BookOpen size={26} />} title="Sem caderneta">
          <Link to="/cadernetas" className="font-bold text-pri">
            Escolhe uma caderneta
          </Link>{' '}
          para começar a trocar.
        </EmptyState>
      ) : tab === 'lista' ? (
        <MinhaLista />
      ) : (
        <Sugestoes album={album} onSent={() => setTab('propostas')} />
      )}
    </section>
  )
}

/** "A minha lista" para partilhar fora da app (Fase 3). */
function MinhaLista() {
  const { album, collection } = useUserData()
  const counts = useMemo(() => collection?.counts ?? {}, [collection])
  const top = useMemo(() => (album ? topDups(album, counts, 12) : []), [album, counts])
  if (!album) return null
  return (
    <div className="flex flex-col gap-3">
      <p className="text-tx2">
        Partilha os teus repetidos e o que te falta com quem quiseres, mesmo quem não usa a app.
      </p>
      <ExportList album={album} counts={counts} />

      {top.length > 0 && (
        <div>
          <h2 className="mt-3 mb-2 font-d text-[18px] font-bold tracking-[.03em] uppercase">
            Mais repetidos
          </h2>
          <ul className="flex flex-wrap gap-2">
            {top.map(({ sticker, extra }) => (
              <li
                key={sticker.n}
                className="flex h-9 items-center gap-1.5 rounded-full border border-line bg-s1 px-3 text-[13px]"
                title={sticker.name}
              >
                <b className="font-d text-[16px]">{sticker.n}</b>
                <span className="max-w-[110px] truncate text-tx2">{sticker.name}</span>
                <span className="rounded-full bg-cyan/14 px-1.5 font-bold text-cyan">+{extra}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
