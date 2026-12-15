import { ChevronRight, RefreshCw, Star, Users, WifiOff } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../auth/context'
import { useUserData } from '../../data/context'
import { useTrades } from '../../data/tradesContext'
import type { Album } from '../../lib/album'
import {
  balanceText,
  openTradeWith,
  shortName,
  suggestions,
  timeAgo,
  tradeIndex,
  type Match,
} from '../../lib/trades'
import { Button } from '../Button'
import { Badge, Banner, EmptyState, TradeCount } from '../ui'
import { useOnline } from '../useOnline'
import { Avatar, GiveGet } from './bits'
import { PropostaSheet } from './PropostaSheet'
import { reportError } from '../../lib/status'

/** Separador Sugestões: trocas perfeitas primeiro, depois quem só tem (ou só quer) cromos. */
export function Sugestoes({ album, onSent }: { album: Album; onSent: () => void }) {
  const { user } = useAuth()
  const { collection, tradingEnabled } = useUserData()
  const { listings, loadListings, setTradingEnabled, trades, hidden } = useTrades()
  const online = useOnline()
  const counts = useMemo(() => collection?.counts ?? {}, [collection])
  const [open, setOpen] = useState<Match | null>(null)
  const [enabling, setEnabling] = useState(false)

  useEffect(() => {
    if (tradingEnabled) loadListings(album.id)
  }, [tradingEnabled, album.id, loadListings])

  const mine = listings?.albumId === album.id ? listings : null
  // Quem já tem uma proposta em aberto comigo (pendente ou combinada) sai das sugestões: essa
  // troca segue em Propostas. Fica só uma nota a dizer onde está.
  // Quem bloqueei, ou me bloqueou, também não aparece.
  const all = useMemo(
    () =>
      mine?.listings
        ? suggestions(
            album,
            counts,
            mine.listings.filter((l) => !hidden.has(l.uid)),
            user!.uid,
          )
        : null,
    [mine, album, counts, user, hidden],
  )
  const { result, busyWith } = useMemo(() => {
    if (!all) return { result: null, busyWith: [] as string[] }
    const busy = (m: Match) => !!openTradeWith(trades, album.id, m.listing.uid)
    return {
      result: {
        perfect: all.perfect.filter((m) => !busy(m)),
        others: all.others.filter((m) => !busy(m)),
      },
      busyWith: [...all.perfect, ...all.others]
        .filter(busy)
        .map((m) => shortName(m.listing.displayName)),
    }
  }, [all, trades, album.id])
  const byN = useMemo(() => tradeIndex(album), [album])

  if (!tradingEnabled)
    return (
      <div className="flex flex-col gap-3">
        <EmptyState icon={<Users size={26} />} title="Trocar com os convidados">
          Para veres sugestões, aparece também nas sugestões dos outros: eles passam a ver os teus
          repetidos e o que te falta. Só os convidados da app veem, e podes desligar no Perfil.
        </EmptyState>
        <Button
          variant="pri"
          disabled={enabling || !online}
          onClick={() => {
            setEnabling(true)
            setTradingEnabled(true)
              .catch((err) => reportError('Trocas', err))
              .finally(() => setEnabling(false))
          }}
        >
          {enabling ? 'A ligar…' : 'Aparecer nas sugestões de troca'}
        </Button>
        {!online && <Offline />}
      </div>
    )

  const refresh = (
    <button
      type="button"
      onClick={() => loadListings(album.id, true)}
      disabled={!online || (!!mine && !mine.listings && !mine.error)}
      className="flex h-9 items-center gap-1.5 rounded-full border border-line bg-s1 px-3 text-[13px] font-semibold text-tx2 disabled:opacity-50"
    >
      <RefreshCw size={14} /> Atualizar
    </button>
  )

  const card = (m: Match, highlight: boolean) => {
    return (
      <div
        key={m.listing.uid}
        className={`rounded-lg border bg-s1 p-3.5 ${highlight ? 'border-pri/35' : 'border-line'}`}
      >
        <div className="flex items-center gap-3">
          <Avatar name={m.listing.displayName} photo={m.listing.photoURL} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{shortName(m.listing.displayName)}</p>
            <p className="text-[12px] text-tx2">Lista atualizada {timeAgo(m.listing.updatedAt)}</p>
          </div>
          <Badge tone="pri">
            <TradeCount get={m.suggestion.get.length} give={m.suggestion.give.length} />
          </Badge>
        </div>
        <div className="mt-3.5">
          <GiveGet receive={m.suggestion.get} give={m.suggestion.give} byN={byN} />
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-[12px] text-tx2">
          <Star size={14} className="text-gold" />
          {balanceText(album, m.suggestion.get, m.suggestion.give)}
        </p>
        <Button variant="pri" className="mt-3" onClick={() => setOpen(m)}>
          Propor esta troca
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {!online && <Offline />}
      {mine?.error && (
        <Banner tone="error">
          Não foi possível ver os outros convidados. Confirma a rede e carrega em Atualizar.
        </Banner>
      )}

      {!result && !mine?.error && <div className="h-56 animate-pulse rounded-lg bg-s1" />}

      {result && result.perfect.length === 0 && result.others.length === 0 && (
        <EmptyState
          icon={<Users size={26} />}
          title={busyWith.length ? 'Sem mais sugestões' : 'Ninguém para trocar (ainda)'}
        >
          {busyWith.length
            ? 'Já tens propostas com todos os convidados que podem trocar contigo nesta caderneta.'
            : 'Nenhum convidado tem cromos que te faltem nem precisa dos teus repetidos nesta caderneta. Só aparecem os convidados que ligaram "Aparecer nas sugestões de troca".'}
        </EmptyState>
      )}

      {result && result.perfect.length > 0 && (
        <>
          <div className="flex items-center justify-between">
            <h2 className="font-d text-[18px] font-bold tracking-[.03em] uppercase">
              Trocas perfeitas
            </h2>
            {refresh}
          </div>
          {result.perfect.map((m, i) => card(m, i === 0))}
        </>
      )}

      {result && result.others.length > 0 && (
        <div>
          <div className="mt-2 mb-2 flex items-center justify-between">
            <h2 className="font-d text-[18px] font-bold tracking-[.03em] uppercase">
              Mais pessoas
            </h2>
            {result.perfect.length === 0 && refresh}
          </div>
          <div className="rounded-lg border border-line bg-s1">
            {result.others.map((m) => (
              <button
                key={m.listing.uid}
                type="button"
                onClick={() => setOpen(m)}
                className="flex min-h-14 w-full items-center gap-3 border-t border-line px-3.5 py-2.5 text-left first:border-t-0"
              >
                <Avatar name={m.listing.displayName} photo={m.listing.photoURL} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">
                    {shortName(m.listing.displayName)}
                  </span>
                  <span className="block text-[12px] text-tx2">
                    Tem <b className="text-pri">{m.canGet.length}</b>{' '}
                    {m.canGet.length === 1 ? 'que te falta' : 'que te faltam'} · quer{' '}
                    <b className="text-cyan">{m.canGive.length}</b> teus
                  </span>
                </span>
                <ChevronRight size={18} className="text-tx3" />
              </button>
            ))}
          </div>
        </div>
      )}

      {result && result.perfect.length === 0 && result.others.length === 0 && (
        <div className="flex justify-center">{refresh}</div>
      )}

      {busyWith.length > 0 && (
        <button
          type="button"
          onClick={onSent}
          className="mt-1 rounded border border-line px-3.5 py-3 text-left text-[13px] text-tx2"
        >
          <span className="block">Já tens proposta em aberto com {busyWith.join(', ')}</span>
          <b className="text-tx underline">Ver em Propostas</b>
        </button>
      )}

      {open && (
        <PropostaSheet
          match={open}
          album={album}
          counts={counts}
          onClose={() => setOpen(null)}
          onSent={() => {
            setOpen(null)
            onSent()
          }}
        />
      )}
    </div>
  )
}

export function Offline() {
  return (
    <Banner tone="warn" icon={<WifiOff size={16} className="text-amber" />}>
      As trocas precisam de rede. Quando voltares a ficar online, as propostas aparecem.
    </Banner>
  )
}
