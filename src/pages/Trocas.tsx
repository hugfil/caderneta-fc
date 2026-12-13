import { ArrowLeftRight, BookOpen } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { ExportList } from '../components/ExportList'
import { Banner, EmptyState } from '../components/ui'
import { useUserData } from '../data/context'
import { topDups } from '../lib/stats'

/** Fase 3: "A minha lista" para partilhar fora da app. As trocas entre convidados chegam na Fase 4. */
export function Trocas() {
  const { album, collection, loading } = useUserData()
  const counts = useMemo(() => collection?.counts ?? {}, [collection])
  const top = useMemo(() => (album ? topDups(album, counts, 12) : []), [album, counts])

  if (loading) return <div className="h-40 animate-pulse rounded-lg bg-s1" />
  if (!album)
    return (
      <EmptyState icon={<BookOpen size={26} />} title="Sem caderneta">
        <Link to="/cadernetas" className="font-bold text-pri">
          Escolhe uma caderneta
        </Link>{' '}
        para fazer a tua lista de trocas.
      </EmptyState>
    )

  return (
    <section className="flex flex-col gap-3">
      <h1 className="font-d text-[32px] leading-none font-bold uppercase">A minha lista</h1>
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

      <div className="mt-3">
        <Banner tone="info" icon={<ArrowLeftRight size={16} className="text-cyan" />}>
          Sugestões e propostas de troca com os outros convidados chegam na próxima fase.
        </Banner>
      </div>
    </section>
  )
}
