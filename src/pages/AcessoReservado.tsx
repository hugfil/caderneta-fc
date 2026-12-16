import { onSnapshot } from 'firebase/firestore'
import { Clock, ShieldAlert, ShieldX } from 'lucide-react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useAuth } from '../auth/context'
import { Button } from '../components/Button'
import { Banner, Field } from '../components/ui'
import {
  LIMITS,
  requestRef,
  sendRequest,
  SOURCES,
  type AccessRequest,
  type RequestSource,
} from '../lib/requests'
import { CONTACT_EMAIL, contactHrefFor } from '../lib/contact'
import { reportError } from '../lib/status'

/**
 * Quem entra sem convite: pede acesso ao admin com algumas linhas sobre quem é. O pedido fica à
 * vista em tempo real; quando o admin o aceita, a app abre sozinha.
 */
export function AcessoReservado() {
  const { user, signOut, retry } = useAuth()
  const [req, setReq] = useState<AccessRequest | null | undefined>(undefined)
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    if (!user) return
    return onSnapshot(
      requestRef(user.uid),
      (snap) => setReq(snap.exists() ? (snap.data() as AccessRequest) : null),
      (err) => {
        reportError('Pedido de acesso', err)
        setReq(null)
      },
    )
  }, [user])

  // Aceite: o convite já está na lista, volta a confirmar o acesso e entra.
  useEffect(() => {
    if (req?.status === 'accepted') retry()
  }, [req?.status, retry])

  if (!user || req === undefined)
    return <main className="min-h-dvh" aria-busy="true" aria-label="A carregar" />

  const showForm = req === null || editing

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-6 py-10">
      {showForm ? (
        <RequestForm
          uid={user.uid}
          email={user.email ?? ''}
          initial={req ?? { name: user.displayName ?? '' }}
          onDone={() => setEditing(false)}
          onCancel={req ? () => setEditing(false) : undefined}
        />
      ) : req.status === 'rejected' ? (
        <Status icon={<ShieldX size={30} />} tone="red" title="Pedido não aceite">
          Quem gere a app não aceitou este pedido. Se achas que é engano, fala diretamente com ele.
        </Status>
      ) : (
        <>
          <Status icon={<Clock size={30} />} tone="pri" title="Pedido enviado">
            Quem gere a app vai ver o teu pedido. Quando for aceite, a app abre aqui sozinha, ou da
            próxima vez que entrares.
          </Status>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-lg border border-line bg-s1 p-3 text-[13px]">
            <dt className="text-tx3">Email</dt>
            <dd className="truncate font-semibold">{user.email}</dd>
            <dt className="text-tx3">Nome</dt>
            <dd className="truncate">{req.name}</dd>
            <dt className="text-tx3">Localidade</dt>
            <dd className="truncate">{req.locality}</dd>
            <dt className="text-tx3">Quem és</dt>
            <dd className="[overflow-wrap:anywhere]">{req.note}</dd>
          </dl>
          <Button onClick={() => setEditing(true)}>Corrigir o pedido</Button>
        </>
      )}
      <div className="flex flex-col items-center gap-2 text-[13px] text-tx2">
        <p>
          Dúvidas?{' '}
          <a
            href={contactHrefFor('Pedido de acesso', 'Escreve aqui a tua dúvida sobre o acesso.', {
              name: req?.name || user?.displayName,
              email: user?.email,
              uid: user?.uid,
            })}
            className="font-semibold text-tx underline"
          >
            {CONTACT_EMAIL}
          </a>
        </p>
        <button type="button" onClick={signOut}>
          Usar outra conta
        </button>
      </div>
    </main>
  )
}

function Status({
  icon,
  tone,
  title,
  children,
}: {
  icon: ReactNode
  tone: 'pri' | 'red' | 'amber'
  title: string
  children: ReactNode
}) {
  const ring = {
    pri: 'bg-pri/15 text-pri',
    red: 'bg-red/15 text-red',
    amber: 'bg-amber/15 text-amber',
  }[tone]
  return (
    <div>
      <span className={`grid size-16 place-items-center rounded-full ${ring}`}>{icon}</span>
      <h1 className="mt-6 font-d text-[32px] leading-none font-bold uppercase">{title}</h1>
      <p className="mt-3 text-tx2">{children}</p>
    </div>
  )
}

function RequestForm({
  uid,
  email,
  initial,
  onDone,
  onCancel,
}: {
  uid: string
  email: string
  initial: Partial<AccessRequest>
  onDone: () => void
  onCancel?: () => void
}) {
  const [name, setName] = useState(initial.name ?? '')
  const [locality, setLocality] = useState(initial.locality ?? '')
  const [source, setSource] = useState<RequestSource>(initial.source ?? 'amigo')
  const [note, setNote] = useState(initial.note ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim() || !locality.trim() || !note.trim())
      return setError('Preenche todos os campos, para quem gere a app saber quem és.')
    setBusy(true)
    setError(null)
    try {
      await sendRequest(uid, email, { name, locality, source, note })
      onDone()
    } catch (err) {
      reportError('Pedido de acesso', err)
      setError('Não foi possível enviar o pedido. Tenta outra vez.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Status icon={<ShieldAlert size={30} />} tone="amber" title="Pedir acesso">
        A Caderneta FC é só para convidados. Diz-nos quem és e o pedido segue para quem gere a app.
      </Status>
      <p className="-mt-2 truncate text-[13px] text-tx3">
        Conta: <b className="font-semibold text-tx2">{email}</b>
      </p>
      <Field
        label="Nome"
        autoComplete="name"
        required
        maxLength={LIMITS.name}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="O teu nome"
      />
      <Field
        label="Localidade"
        autoComplete="address-level2"
        required
        maxLength={LIMITS.locality}
        value={locality}
        onChange={(e) => setLocality(e.target.value)}
        placeholder="Ex.: Braga"
      />
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-[11px] font-bold tracking-wider text-tx3 uppercase">
          Como soubeste da app?
        </legend>
        <div className="flex gap-1 rounded border border-line bg-s1 p-1">
          {SOURCES.map((o) => (
            <label
              key={o.value}
              className={`flex h-9 flex-1 cursor-pointer items-center justify-center rounded-[9px] text-[13px] font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-pri ${source === o.value ? 'bg-pri/15 text-pri ring-1 ring-pri/40 ring-inset' : 'text-tx2'}`}
            >
              <input
                type="radio"
                name="source"
                value={o.value}
                checked={source === o.value}
                onChange={() => setSource(o.value)}
                className="sr-only"
              />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex flex-col gap-1.5">
        <span className="text-[11px] font-bold tracking-wider text-tx3 uppercase">
          Quem és, ou quem te falou da app
        </span>
        <textarea
          required
          rows={3}
          maxLength={LIMITS.note}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ex.: sou o primo do Rui, ele mostrou-me a app no Natal"
          aria-describedby="note-hint"
          className="w-full resize-none rounded border border-line bg-s1 px-3 py-2.5 text-[15px] text-tx outline-none placeholder:text-tx3 focus:border-pri"
        />
        <span id="note-hint" className="text-[12px] text-tx3">
          De preferência, indica o nome da pessoa que te falou da app.
        </span>
      </label>
      {error && <Banner tone="error">{error}</Banner>}
      <Button type="submit" variant="pri" disabled={busy}>
        {busy ? 'A enviar…' : onCancel ? 'Guardar o pedido' : 'Enviar pedido'}
      </Button>
      {onCancel && (
        <button type="button" className="text-[13px] text-tx2" onClick={onCancel}>
          Cancelar
        </button>
      )}
    </form>
  )
}
