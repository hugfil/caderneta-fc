import { Send } from 'lucide-react'
import { doc, getDoc } from 'firebase/firestore'
import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../auth/context'
import { useTrades } from '../../data/tradesContext'
import { cmpN, type Album, type Counts, type Sticker } from '../../lib/album'
import { db } from '../../lib/firebase'
import {
  balanceText,
  MAX_PER_SIDE,
  rejectionId,
  shortName,
  tradeIndex,
  wasRejected,
  type Match,
  type RejectedTrade,
} from '../../lib/trades'
import { Button } from '../Button'
import { Sheet } from '../Sheet'
import { Banner, TradeCount } from '../ui'
import { NumChip } from './bits'
import { reportError } from '../../lib/status'

/**
 * Montar uma proposta: começa com a sugestão (k ↔ k) e deixa escolher à mão
 * o que recebes (repetidos do outro que te faltam) e o que dás (os teus repetidos).
 */
export function PropostaSheet({
  match,
  album,
  counts,
  onClose,
  onSent,
}: {
  match: Match
  album: Album
  counts: Counts
  onClose: () => void
  onSent: () => void
}) {
  const { propose } = useTrades()
  const { user } = useAuth()
  const uid = user!.uid
  const [get, setGet] = useState(() => new Set(match.suggestion.get))
  const [give, setGive] = useState(() => new Set(match.suggestion.give))
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const name = shortName(match.listing.displayName)
  const index = useMemo(() => tradeIndex(album), [album])

  // Propostas que esta pessoa já me recusou nesta caderneta: não se podem repetir iguais.
  const [rejected, setRejected] = useState<RejectedTrade[]>([])
  useEffect(() => {
    let alive = true
    getDoc(doc(db, 'tradeRejections', rejectionId(album.id, uid, match.listing.uid)))
      .then((snap) => {
        if (alive && snap.exists()) setRejected((snap.get('rejected') as RejectedTrade[]) ?? [])
      })
      .catch((err) => reportError('Recusadas', err))
    return () => {
      alive = false
    }
  }, [album.id, uid, match.listing.uid])

  // Os meus outros repetidos (que o outro já tem): também se podem oferecer.
  const otherDups = useMemo(() => {
    const wanted = new Set(match.canGive.map((s) => s.n))
    return album.stickers
      .filter((s) => (counts[s.n] ?? 0) >= 2 && !wanted.has(s.n))
      .sort((a, b) => cmpN(a.n, b.n))
  }, [album, counts, match])
  const [showOther, setShowOther] = useState(false)

  const toggle = (set: Set<string>, setter: (s: Set<string>) => void, n: string) => {
    const next = new Set(set)
    if (next.has(n)) next.delete(n)
    else next.add(n)
    setter(next)
  }

  const order = (s: Set<string>) => [...s].sort(cmpN)
  const getList = order(get)
  const giveList = order(give)
  const tooMany = getList.length > MAX_PER_SIDE || giveList.length > MAX_PER_SIDE
  const empty = getList.length + giveList.length === 0
  const repeated = !empty && wasRejected(rejected, giveList, getList)

  const send = async () => {
    setSending(true)
    setError(null)
    try {
      await propose(match.listing, getList, giveList)
      onSent()
    } catch (err) {
      reportError('Proposta', err)
      setError('Não foi possível enviar. Confirma que tens rede e tenta outra vez.')
      setSending(false)
    }
  }

  const chips = (list: Sticker[], tone: 'get' | 'give', set: Set<string>, faded = false) => (
    <div className="flex flex-wrap gap-1.5">
      {list.map((s) => (
        <NumChip
          key={s.n}
          n={s.n}
          tone={tone}
          sticker={index.get(s.n)}
          faded={faded}
          on={set.has(s.n)}
          onClick={() => (tone === 'get' ? toggle(get, setGet, s.n) : toggle(give, setGive, s.n))}
        />
      ))}
    </div>
  )

  return (
    <Sheet open onClose={onClose} title={`Troca com ${name}`}>
      <div className="flex flex-col gap-5">
        <div>
          <p className="mb-1 text-[11px] font-bold tracking-wider text-pri uppercase">
            Recebes · {getList.length}
          </p>
          <p className="mb-2 text-[12px] text-tx2">
            Repetidos de {name} que te faltam. Toca para escolher.
          </p>
          {match.canGet.length ? (
            chips(match.canGet, 'get', get)
          ) : (
            <p className="text-[13px] text-tx3">{name} não tem repetidos que te faltem.</p>
          )}
        </div>

        <div>
          <p className="mb-1 text-[11px] font-bold tracking-wider text-cyan uppercase">
            Dás · {giveList.length}
          </p>
          <p className="mb-2 text-[12px] text-tx2">Repetidos teus que {name} não tem ainda.</p>
          {match.canGive.length ? (
            chips(match.canGive, 'give', give)
          ) : (
            <p className="text-[13px] text-tx3">Não tens repetidos que faltem a {name}.</p>
          )}
          {otherDups.length > 0 && (
            <div className="mt-3">
              {showOther ? (
                <>
                  <p className="mb-2 text-[12px] text-tx2">
                    Outros repetidos teus, que {name} já tem:
                  </p>
                  {chips(otherDups, 'give', give, true)}
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowOther(true)}
                  className="text-[13px] font-bold text-pri"
                >
                  Mostrar os outros {otherDups.length} repetidos
                </button>
              )}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-line bg-s1 p-3 text-[13px]">
          <p className="font-d text-[20px] font-bold">
            <TradeCount get={getList.length} give={giveList.length} />
          </p>
          <p className="text-tx2">
            {empty ? 'Escolhe pelo menos um cromo.' : balanceText(album, getList, giveList)}
          </p>
        </div>

        {tooMany && (
          <Banner tone="warn">No máximo {MAX_PER_SIDE} cromos de cada lado por proposta.</Banner>
        )}
        {repeated && (
          <Banner tone="warn">
            {name} já recusou esta proposta. Muda pelo menos um cromo para a enviar.
          </Banner>
        )}
        {error && <Banner tone="error">{error}</Banner>}

        <Button variant="pri" disabled={empty || tooMany || repeated || sending} onClick={send}>
          <Send size={18} /> {sending ? 'A enviar…' : 'Enviar proposta'}
        </Button>
        <p className="-mt-2 text-center text-[12px] text-tx3">
          {name} vê a proposta em Trocas › Propostas e pode aceitar ou recusar.
        </p>
      </div>
    </Sheet>
  )
}
