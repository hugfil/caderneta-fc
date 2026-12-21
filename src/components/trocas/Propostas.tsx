import { Ban, Check, Circle, Inbox, MessageCircle, Phone } from 'lucide-react'
import { doc, getDoc } from 'firebase/firestore'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAuth } from '../../auth/context'
import { useUserData } from '../../data/context'
import { useTrades } from '../../data/tradesContext'
import {
  listingId,
  mySide,
  noLongerDup,
  shortName,
  timeAgo,
  tradeIndex,
  tradeGroup,
  type Trade,
  type TradeGroup,
  type TradeSticker,
} from '../../lib/trades'
import { Button } from '../Button'
import { Toast, type ToastTone } from '../Toast'
import { Badge, Banner, EmptyState, TradeCount } from '../ui'
import { useOnline } from '../useOnline'
import { Avatar, GiveGet } from './bits'
import { Offline } from './Sugestoes'
import { db } from '../../lib/firebase'
import { reportError } from '../../lib/status'
import { formatPhone, tradeMessage, waLink } from '../../lib/whatsapp'
import { Link } from 'react-router'

const STATUS_LABEL: Record<Trade['status'], string> = {
  pending: 'À espera de resposta',
  accepted: 'Combinada',
  rejected: 'Recusada',
  cancelled: 'Cancelada',
  completed: 'Concluída',
}

/** Quantas propostas terminadas se mostram no histórico. */
const HISTORY = 10

/** Separador Propostas, agrupado pelo que tenho de fazer: responder, trocar em mão, enviadas. */
export function Propostas() {
  const { user } = useAuth()
  const uid = user!.uid
  const { trades, tradesLoading, tradesError } = useTrades()
  const { album } = useUserData()
  const online = useOnline()
  const [toast, setToast] = useState<{
    key: number
    title: string
    detail?: string
    tone?: ToastTone
  } | null>(null)

  const byN = useMemo(() => (album ? tradeIndex(album) : new Map()), [album])
  const groups = useMemo(() => {
    const g: Record<TradeGroup, Trade[]> = { respond: [], meet: [], sent: [], done: [] }
    for (const t of trades) g[tradeGroup(t, uid)].push(t)
    g.done = g.done.slice(0, HISTORY)
    return g
  }, [trades, uid])

  const photos = useOtherPhotos(
    [...groups.respond, ...groups.meet, ...groups.sent, ...groups.done],
    uid,
  )

  if (tradesLoading) return <div className="h-40 animate-pulse rounded-lg bg-s1" />

  const say = (title: string, detail?: string, tone?: ToastTone) =>
    setToast({ key: Date.now(), title, detail, tone })
  const props = {
    uid,
    byN: album ? byN : undefined,
    activeAlbumId: album?.id ?? null,
    photos,
    say,
  }
  const nothing = Object.values(groups).every((g) => g.length === 0)

  return (
    <div className="flex flex-col gap-3">
      {!online && <Offline />}
      {tradesError && (
        <Banner tone="error">
          Não foi possível carregar as propostas. Confirma a rede e volta a abrir este separador.
        </Banner>
      )}
      {nothing && !tradesError && (
        <EmptyState icon={<Inbox size={26} />} title="Sem propostas">
          Quando propuseres uma troca ou alguém te propuser, aparece aqui.
        </EmptyState>
      )}

      <Group title="Para responder" list={groups.respond}>
        {(t) => <Responder key={t.id} t={t} {...props} />}
      </Group>
      <Group title="Combinadas: falta trocar em mão" list={groups.meet}>
        {(t) => <Combinada key={t.id} t={t} {...props} />}
      </Group>
      <Group title="Enviadas" list={groups.sent}>
        {(t) => <Enviada key={t.id} t={t} {...props} />}
      </Group>
      <Group title="Histórico" list={groups.done}>
        {(t) => <Historico key={t.id} t={t} {...props} />}
      </Group>

      {toast && (
        <Toast
          key={toast.key}
          title={toast.title}
          detail={toast.detail}
          tone={toast.tone}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  )
}

/**
 * As fotos das pessoas com quem troco. A proposta só guarda o nome; a foto vem do anúncio público
 * de cada um (tradeListings, o mesmo que as Sugestões usam), lido uma vez por pessoa. Se a pessoa
 * já não aparece nas trocas, fica com as iniciais.
 */
function useOtherPhotos(trades: Trade[], uid: string) {
  const { listings } = useTrades()
  const [fetched, setFetched] = useState<Map<string, string | null>>(new Map())
  const wanted = useMemo(() => {
    const m = new Map<string, string>()
    for (const t of trades) {
      const other = mySide(t, uid).otherUid
      if (!m.has(other)) m.set(other, listingId(t.albumId, other))
    }
    return m
  }, [trades, uid])

  useEffect(() => {
    const missing = [...wanted].filter(([other]) => !fetched.has(other))
    if (missing.length === 0) return
    let alive = true
    Promise.all(
      missing.map(([other, id]) =>
        getDoc(doc(db, 'tradeListings', id))
          .then(
            (snap) => [other, (snap.get('photoURL') as string | null | undefined) ?? null] as const,
          )
          .catch(() => [other, null] as const),
      ),
    ).then((pairs) => {
      if (!alive) return
      setFetched((cur) => {
        const next = new Map(cur)
        for (const [other, photo] of pairs) next.set(other, photo)
        return next
      })
    })
    return () => {
      alive = false
    }
  }, [wanted, fetched])

  return useMemo(() => {
    const m = new Map(fetched)
    // As Sugestões já carregadas têm a foto mais recente.
    for (const l of listings?.listings ?? []) if (l.photoURL) m.set(l.uid, l.photoURL)
    return m
  }, [fetched, listings])
}

interface ItemProps {
  t: Trade
  uid: string
  byN?: Map<string, TradeSticker>
  activeAlbumId: string | null
  /** Foto de cada pessoa (por uid), lida do seu anúncio de trocas. */
  photos: Map<string, string | null>
  say: (title: string, detail?: string, tone?: ToastTone) => void
}

function Group({
  title,
  list,
  children,
}: {
  title: string
  list: Trade[]
  children: (t: Trade) => ReactNode
}) {
  if (list.length === 0) return null
  return (
    <div className="flex flex-col gap-2">
      <h2 className="mt-2 text-[11px] font-bold tracking-wider text-tx3 uppercase">{title}</h2>
      {list.map(children)}
    </div>
  )
}

function Head({ t, uid, activeAlbumId, photos, right }: ItemProps & { right?: ReactNode }) {
  const s = mySide(t, uid)
  const name = shortName(s.otherName)
  const sub =
    t.status === 'pending'
      ? s.mine
        ? `Enviada ${timeAgo(t.createdAt)}`
        : `Recebida ${timeAgo(t.createdAt)}`
      : `${STATUS_LABEL[t.status]} ${timeAgo(t.updatedAt)}`
  return (
    <div className="flex items-center gap-3">
      <Avatar name={s.otherName} photo={photos.get(s.otherUid)} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold">
          {t.status === 'pending' && !s.mine ? `${name} propõe` : name}
        </p>
        <p className="truncate text-[12px] text-tx2">
          {sub} · <TradeCount get={s.receive.length} give={s.give.length} />
          {t.albumId !== activeAlbumId && ` · ${t.albumName}`}
        </p>
      </div>
      {right}
    </div>
  )
}

/** Guarda o estado "a enviar" e mostra o erro de rede, igual para todos os botões. */
function useAction(say: ItemProps['say']) {
  const [busy, setBusy] = useState(false)
  const run = async (fn: () => Promise<void>, ok: string, okDetail?: string) => {
    setBusy(true)
    try {
      await fn()
      say(ok, okDetail)
    } catch (err) {
      reportError('Troca', err)
      say('A troca não foi atualizada', 'Confirma que tens rede e tenta outra vez.', 'err')
    } finally {
      setBusy(false)
    }
  }
  return { busy, run }
}

function Responder(p: ItemProps) {
  const { t, uid, byN, say } = p
  const { respond, block } = useTrades()
  const { collections } = useUserData()
  const online = useOnline()
  const { busy, run } = useAction(say)
  const [blocking, setBlocking] = useState(false)
  const s = mySide(t, uid)
  const name = shortName(s.otherName)
  const missing = noLongerDup(collections[t.albumId]?.counts ?? {}, s.give)
  return (
    <div className="rounded-lg border border-line bg-s1 p-3.5">
      <Head {...p} right={<Badge tone="gold">Nova</Badge>} />
      <div className="mt-3">
        <GiveGet receive={s.receive} give={s.give} byN={byN} max={8} />
      </div>
      {missing.length > 0 && (
        <div className="mt-3">
          <Banner tone="warn">
            Já não tens repetido: {missing.map((n) => `#${n}`).join(' ')}. Se aceitares, ficas sem
            esse cromo na caderneta.
          </Banner>
        </div>
      )}
      <div className="mt-3 flex gap-2">
        <Button
          disabled={busy || !online}
          onClick={() => run(() => respond(t, false), 'Proposta recusada')}
        >
          Recusar
        </Button>
        <Button
          variant="pri"
          disabled={busy || !online}
          onClick={() =>
            run(
              () => respond(t, true),
              'Proposta aceite',
              'Combinem pelo WhatsApp. Depois de trocarem, carrega em "Recebi os cromos".',
            )
          }
        >
          Aceitar
        </Button>
      </div>
      {!blocking ? (
        <Button
          variant="ghost"
          className="mt-1 h-10 text-[13px]"
          disabled={busy || !online}
          onClick={() => setBlocking(true)}
        >
          <Ban size={16} aria-hidden /> Bloquear {name}
        </Button>
      ) : (
        <div className="mt-3 rounded border border-red/40 bg-red/8 p-3">
          <p className="text-[13px]">
            Bloquear {name}? Esta proposta é recusada e deixam de se ver nas sugestões de troca, por
            isso {name} não te pode propor mais trocas. Podes desbloquear no Perfil.
          </p>
          <div className="mt-3 flex gap-2">
            <Button disabled={busy} onClick={() => setBlocking(false)}>
              Voltar
            </Button>
            <Button
              variant="danger"
              disabled={busy || !online}
              onClick={() =>
                run(
                  () => block(s.otherUid, s.otherName),
                  `${name} bloqueado`,
                  'Podes desbloquear no Perfil, em Trocas.',
                )
              }
            >
              Bloquear
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function Combinada(p: ItemProps) {
  const { t, uid, byN, say } = p
  const { confirmReceived, cancel } = useTrades()
  const online = useOnline()
  const { busy, run } = useAction(say)
  const [confirming, setConfirming] = useState(false)
  const s = mySide(t, uid)
  const name = shortName(s.otherName)
  const nobody = !s.iReceived && !s.otherReceived

  const step = (done: boolean, label: string) => (
    <span className={`flex items-center gap-2 text-[13px] ${done ? '' : 'text-tx2'}`}>
      {done ? <Check size={16} className="text-pri" /> : <Circle size={16} className="text-s3" />}
      {label}
    </span>
  )

  return (
    <div className="rounded-lg border border-line bg-s1 p-3.5">
      <Head {...p} />
      <div className="mt-3">
        <GiveGet receive={s.receive} give={s.give} byN={byN} max={8} />
      </div>
      <Combinar {...p} />

      <h3 className="mt-4 text-[11px] font-bold tracking-wider text-tx3 uppercase">
        Depois de trocarem em mão
      </h3>
      <p className="mt-1 text-[12px] text-tx2">
        Cada um carrega em "Recebi os cromos". A troca fica concluída quando os dois confirmarem.
      </p>
      <div className="mt-2 flex flex-col gap-1.5 rounded border border-line p-2.5">
        {step(
          s.iReceived,
          s.iReceived ? 'Tu já confirmaste que recebeste' : 'Tu ainda não confirmaste',
        )}
        {step(
          s.otherReceived,
          s.otherReceived ? `${name} já confirmou que recebeu` : `${name} ainda não confirmou`,
        )}
      </div>

      {!s.iReceived && !confirming && (
        <>
          <Button
            variant="pri"
            className="mt-3"
            disabled={busy || !online}
            onClick={() => setConfirming(true)}
          >
            <Check size={18} /> Recebi os cromos
          </Button>
          <p className="mt-3 text-[12px] text-tx3">
            Ao confirmar, {count(s.receive.length)} entra{s.receive.length === 1 ? '' : 'm'} na tua
            caderneta e{' '}
            {s.give.length === 1 ? 'sai 1 repetido teu' : `saem ${s.give.length} repetidos teus`}.
          </p>
        </>
      )}
      {!s.iReceived && confirming && (
        <div className="mt-3 rounded border border-pri/35 bg-pri/8 p-3">
          <p className="text-[13px]">
            Já trocaste em mão com {name}? A tua caderneta fica atualizada:{' '}
            <b className="text-pri">+{s.receive.length}</b> novos,{' '}
            <b className="text-cyan">−{s.give.length}</b> repetidos.
          </p>
          <div className="mt-3 flex gap-2">
            <Button disabled={busy} onClick={() => setConfirming(false)}>
              Ainda não
            </Button>
            <Button
              variant="pri"
              disabled={busy || !online}
              onClick={() =>
                run(
                  () => confirmReceived(t),
                  s.otherReceived ? 'Troca concluída' : 'Caderneta atualizada',
                  s.otherReceived ? undefined : `Falta ${name} confirmar do lado dele ou dela.`,
                ).then(() => setConfirming(false))
              }
            >
              {busy ? 'A atualizar…' : 'Sim, recebi'}
            </Button>
          </div>
        </div>
      )}
      {s.iReceived && (
        <p className="mt-3 text-[12px] text-tx2">
          A tua caderneta já está atualizada. Falta {name} confirmar que recebeu.
        </p>
      )}

      {nobody && !confirming && (
        <Button
          variant="ghost"
          className="mt-1 h-10 text-[13px]"
          disabled={busy || !online}
          onClick={() => run(() => cancel(t), 'Troca cancelada')}
        >
          Cancelar troca
        </Button>
      )}
    </div>
  )
}

/**
 * Como combinar o encontro: cada um decide se partilha o seu WhatsApp nesta troca. Quem recebe o
 * contacto abre a conversa já com a lista dos cromos escrita.
 */
function Combinar(p: ItemProps) {
  const { t, uid } = p
  const { profile } = useUserData()
  const s = mySide(t, uid)
  const name = shortName(s.otherName)
  const text = tradeMessage({
    myName: shortName(profile.displayName),
    otherName: s.otherName.trim().split(/\s+/)[0] ?? '',
    albumName: t.albumName,
    give: s.give,
    receive: s.receive,
  })

  return (
    <>
      {/* Fora da caixa, para ter a mesma largura do "Recebi os cromos". */}
      {s.otherContact && (
        <a
          href={waLink(s.otherContact, text)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded bg-pri px-4 text-[15px] font-bold text-on-pri shadow-[0_8px_24px_-6px_var(--color-glow)]"
        >
          <MessageCircle size={18} aria-hidden /> Falar com {name} no WhatsApp
        </a>
      )}
      <div className="mt-3 flex flex-col gap-3 rounded border border-line bg-s2/60 p-3">
        {!s.otherContact && (
          <p className="text-[13px] text-tx2">
            {name} não tem o WhatsApp ligado. Combinem a troca de outra forma.
          </p>
        )}

        {profile.whatsapp ? (
          <p className="flex items-center gap-1.5 text-[12px] text-tx2">
            <Phone size={14} className="shrink-0" aria-hidden />
            <span>
              {name} vê o teu WhatsApp ({formatPhone(profile.whatsapp)}). Para deixar de partilhar,
              tira-o no{' '}
              <Link to="/perfil" className="font-bold text-tx underline">
                Perfil
              </Link>
              .
            </span>
          </p>
        ) : (
          <p className="text-[12px] text-tx2">
            Para {name} te poder contactar, liga o WhatsApp no{' '}
            <Link to="/perfil" className="font-bold text-tx underline">
              Perfil
            </Link>{' '}
            (só para maiores de 16).
          </p>
        )}

        <p className="text-[11px] text-tx3">
          A troca é combinada e feita entre vocês, sob a vossa responsabilidade. Encontrem-se num
          sítio público.
        </p>
      </div>
    </>
  )
}

const count = (n: number) => (n === 1 ? '1 cromo' : `${n} cromos`)

function Enviada(p: ItemProps) {
  const { t, uid, byN, say } = p
  const s = mySide(t, uid)
  const { cancel } = useTrades()
  const online = useOnline()
  const { busy, run } = useAction(say)
  return (
    <div className="rounded-lg border border-line bg-s1 p-3.5">
      <Head
        {...p}
        right={
          <button
            type="button"
            disabled={busy || !online}
            onClick={() => run(() => cancel(t), 'Proposta cancelada')}
            className="h-9 shrink-0 rounded px-2 text-[13px] font-bold text-tx2 disabled:opacity-50"
          >
            Cancelar
          </button>
        }
      />
      <div className="mt-3">
        <GiveGet receive={s.receive} give={s.give} byN={byN} max={8} />
      </div>
    </div>
  )
}

function Historico(p: ItemProps) {
  const tone = p.t.status === 'completed' ? 'pri' : 'mute'
  return (
    <div className="rounded-lg border border-line bg-s1/70 p-3.5">
      <Head {...p} right={<Badge tone={tone}>{STATUS_LABEL[p.t.status]}</Badge>} />
    </div>
  )
}
