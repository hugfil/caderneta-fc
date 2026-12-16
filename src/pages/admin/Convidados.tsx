import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  onSnapshot,
  query as fsQuery,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { Check, Copy, Mail, MapPin, Search, Share, Trash2, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useAuth } from '../../auth/context'
import { Button } from '../../components/Button'
import { Sheet } from '../../components/Sheet'
import { Avatar, Badge, Banner, TopBar } from '../../components/ui'
import { db } from '../../lib/firebase'
import { inviteText } from '../../lib/messages'
import { requestRef, sourceLabel, type AccessRequest } from '../../lib/requests'
import { canShare, copyText } from '../../lib/share'
import { reportError } from '../../lib/status'

const ref = doc(db, 'config', 'access')
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Gestão da lista de convidados (config/access). Só admins. */
export function Convidados() {
  const { user } = useAuth()
  const me = user?.email?.toLowerCase()
  const [admins, setAdmins] = useState<string[] | null>(null)
  const [allowed, setAllowed] = useState<string[]>([])
  const [email, setEmail] = useState('')
  const [query, setQuery] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)
  const [requests, setRequests] = useState<(AccessRequest & { id: string })[]>([])
  // Quem já entrou na app (tem perfil), por email: o nome e a foto com que aparece.
  const [joined, setJoined] = useState<Map<string, Person>>(new Map())

  useEffect(
    () =>
      onSnapshot(
        ref,
        (snap) => {
          setAdmins((snap.get('admins') as string[]) ?? [])
          setAllowed((snap.get('allowedEmails') as string[]) ?? [])
        },
        (err) => {
          reportError(err)
          setError('Não foi possível carregar a lista de convidados.')
        },
      ),
    [],
  )

  useEffect(
    () =>
      onSnapshot(
        fsQuery(collection(db, 'accessRequests'), where('status', '==', 'pending')),
        (snap) =>
          setRequests(
            snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as AccessRequest) }))
              .sort((a, b) => (a.createdAt?.toMillis() ?? 0) - (b.createdAt?.toMillis() ?? 0)),
          ),
        (err) => reportError('Pedidos de acesso', err),
      ),
    [],
  )

  useEffect(
    () =>
      onSnapshot(
        collection(db, 'users'),
        (snap) => {
          const m = new Map<string, Person>()
          for (const d of snap.docs) {
            const mail = (d.get('email') as string | undefined)?.toLowerCase()
            if (!mail) continue
            const name = ((d.get('displayName') as string | undefined) ?? '').trim()
            // A foto escolhida na app (avatar) ganha à da conta Google (photoURL).
            const avatar = d.get('avatar') as string | null | undefined
            const photoURL = d.get('photoURL') as string | null | undefined
            m.set(mail, {
              uid: d.id,
              // Contas de email entram com o email como nome até o mudarem no Perfil.
              name: name.toLowerCase() === mail ? '' : name,
              photo: (typeof avatar === 'string' && avatar) || photoURL || null,
            })
          }
          setJoined(m)
        },
        (err) => reportError('Perfis', err),
      ),
    [],
  )

  async function decide(r: AccessRequest & { id: string }, accept: boolean) {
    setError(null)
    setNotice(null)
    try {
      const batch = writeBatch(db)
      if (accept) batch.set(ref, { allowedEmails: arrayUnion(r.email) }, { merge: true })
      batch.update(requestRef(r.id), {
        status: accept ? 'accepted' : 'rejected',
        decidedAt: serverTimestamp(),
      })
      await batch.commit()
      setNotice(
        accept
          ? `${r.name} já pode entrar. A app abre-lhe sozinha.`
          : `Pedido de ${r.name} recusado.`,
      )
    } catch (err) {
      reportError(err)
      setError('Não foi possível responder ao pedido. Tenta outra vez.')
    }
  }

  async function invite() {
    const e = email.trim().toLowerCase()
    setNotice(null)
    if (!EMAIL.test(e)) return setError('Esse email não parece válido.')
    const pending = requests.find((r) => r.email === e)
    if (pending) {
      setEmail('')
      return decide(pending, true)
    }
    if (admins?.includes(e)) return setError('Esse email é de um admin: já tem acesso.')
    if (allowed.includes(e)) {
      setError(null)
      setEmail('')
      setQuery(e)
      return setNotice(
        joined.has(e)
          ? 'Esse email já está na lista de convidados e já entrou na app.'
          : 'Esse email já está na lista de convidados. Ainda não entrou: envia-lhe o link da app.',
      )
    }
    setError(null)
    try {
      await setDoc(ref, { allowedEmails: arrayUnion(e) }, { merge: true })
      setEmail('')
    } catch (err) {
      reportError(err)
      setError('Não foi possível convidar. Tenta outra vez.')
    }
  }

  async function remove(e: string) {
    setRemoving(null)
    try {
      await updateDoc(ref, { allowedEmails: arrayRemove(e) })
    } catch (err) {
      reportError(err)
      setError('Não foi possível remover. Tenta outra vez.')
    }
  }

  async function share(e: string) {
    const text = inviteText(e, location.origin)
    if (canShare()) {
      await navigator.share({ text }).catch(() => {})
      return
    }
    setError(null)
    if (await copyText(text)) setNotice(`Convite para ${e} copiado. Cola-o numa mensagem.`)
    else setError('Não deu para copiar o convite.')
  }

  // Procura por email, nome ou ID (ex.: o ID que veio num email de feedback).
  const q = query.trim().toLowerCase()
  const matches = (e: string) => {
    if (!q) return true
    const p = joined.get(e)
    return e.includes(q) || !!p?.name.toLowerCase().includes(q) || p?.uid.toLowerCase() === q
  }
  const guests = allowed.filter((e) => !admins?.includes(e) && matches(e)).sort()
  const adminList = (admins ?? []).filter(matches)
  // Admins também contam como convidados (config/access): mostrar as duas contas à parte.
  const guestTotal = allowed.filter((e) => !admins?.includes(e)).length
  const adminTotal = admins?.length ?? 0
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

  return (
    <main className="mx-auto max-w-xl px-4 pb-10">
      <TopBar
        title="Convidados"
        back="/perfil"
        subtitle={
          admins
            ? `${adminTotal + guestTotal} com acesso: ${plural(adminTotal, 'admin', 'admins')}, ${plural(guestTotal, 'convidado', 'convidados')}`
            : undefined
        }
      />

      <label
        className="mt-3 block text-[11px] font-bold tracking-wider text-tx3 uppercase"
        htmlFor="invite"
      >
        Convidar por email
      </label>
      <div className="mt-1.5 flex gap-2">
        <div className="flex h-12 flex-1 items-center gap-2 rounded border border-line bg-s1 px-3 focus-within:border-pri">
          <Mail size={16} className="text-tx3" />
          <input
            id="invite"
            type="email"
            inputMode="email"
            autoComplete="off"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && invite()}
            placeholder="amigo@gmail.com"
            className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-tx3"
          />
        </div>
        <Button variant="pri" className="w-auto" disabled={!email.trim()} onClick={invite}>
          Convidar
        </Button>
      </div>
      <p className="mt-3 text-[12px] text-tx3">
        Usa o email com que a pessoa vai entrar, seja conta Google ou email e palavra-passe. Depois
        envia-lhe o link da app.
      </p>
      {error && (
        <div className="mt-3">
          <Banner tone="error">{error}</Banner>
        </div>
      )}
      {notice && (
        <div className="mt-3" role="status">
          <Banner tone="info">{notice}</Banner>
        </div>
      )}

      {requests.length > 0 && (
        <>
          <GroupTitle>Pedidos de acesso ({requests.length})</GroupTitle>
          <ul className="flex flex-col gap-2">
            {requests.map((r) => (
              <li key={r.id} className="rounded-lg border border-amber/35 bg-s1 p-3">
                <p className="font-semibold">{r.name}</p>
                <p className="truncate text-[13px] text-tx2">{r.email}</p>
                <UidButton uid={r.id} />
                <p className="mt-1 flex items-center gap-1 text-[13px] text-tx2">
                  <MapPin size={13} aria-hidden /> {r.locality} · soube por: {sourceLabel(r.source)}
                </p>
                <p className="mt-1.5 rounded bg-s2 px-2.5 py-2 text-[13px] [overflow-wrap:anywhere]">
                  {r.note}
                </p>
                <div className="mt-2.5 flex gap-2">
                  <Button
                    className="h-10"
                    aria-label={`Recusar o pedido de ${r.name} (${r.email})`}
                    onClick={() => decide(r, false)}
                  >
                    <X size={16} aria-hidden /> Recusar
                  </Button>
                  <Button
                    variant="pri"
                    className="h-10"
                    aria-label={`Aceitar o pedido de ${r.name} (${r.email})`}
                    onClick={() => decide(r, true)}
                  >
                    <Check size={16} aria-hidden /> Aceitar
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-5 flex h-10 items-center gap-2 rounded border border-line bg-s1 px-3">
        <Search size={16} className="text-tx3" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Procurar por email, nome ou ID"
          aria-label="Procurar convidados por email, nome ou ID"
          className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-tx3"
        />
      </div>

      {!admins && !error && (
        <div className="mt-2 h-28 animate-pulse rounded-lg border border-line bg-s1" />
      )}
      {admins && (
        <>
          {adminList.length > 0 && (
            <>
              <GroupTitle>Admins</GroupTitle>
              <div className="rounded-lg border border-line bg-s1">
                {adminList.map((e) => (
                  <Row key={e} email={e} person={joined.get(e)}>
                    <Badge>Admin</Badge>
                    {e === me && <span className="text-[12px] text-tx3">Tu</span>}
                  </Row>
                ))}
              </div>
            </>
          )}
          <GroupTitle>Convidados{q ? '' : ` (${guestTotal})`}</GroupTitle>
          <div className="rounded-lg border border-line bg-s1">
            {guests.map((e) => (
              <Row
                key={e}
                email={e}
                person={joined.get(e)}
                sub={
                  joined.has(e)
                    ? `Já entrou${joined.get(e)?.name ? ` · ${joined.get(e)?.name}` : ''}`
                    : 'Ainda não entrou'
                }
              >
                <button
                  type="button"
                  aria-label={`Partilhar convite com ${e}`}
                  onClick={() => share(e)}
                  className="grid size-10 place-items-center text-tx2"
                >
                  <Share size={18} />
                </button>
                <button
                  type="button"
                  aria-label={`Remover ${e}`}
                  onClick={() => setRemoving(e)}
                  className="grid size-10 place-items-center text-tx2"
                >
                  <Trash2 size={18} />
                </button>
              </Row>
            ))}
            {guests.length === 0 && (
              <p className="px-4 py-4 text-[13px] text-tx3">
                {!q
                  ? 'Ainda não convidaste ninguém.'
                  : adminList.length
                    ? 'Nenhum convidado encontrado.'
                    : 'Ninguém encontrado.'}
              </p>
            )}
          </div>
        </>
      )}
      <p className="mt-2 text-[12px] text-tx3">
        Para mudar quem é admin, edita o documento config/access na consola do Firebase.
      </p>

      <Sheet
        open={!!removing}
        onClose={() => setRemoving(null)}
        title={`Remover ${removing ?? ''}?`}
      >
        <p className="mb-4 text-[13px] text-tx2">
          Deixa de conseguir entrar. A coleção fica guardada, caso a voltes a convidar.
        </p>
        <div className="flex gap-2">
          <Button onClick={() => setRemoving(null)}>Cancelar</Button>
          <Button variant="danger" onClick={() => removing && remove(removing)}>
            Remover acesso
          </Button>
        </div>
      </Sheet>
    </main>
  )
}

function GroupTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="mt-4 mb-1.5 text-[11px] font-bold tracking-wider text-tx3 uppercase">
      {children}
    </h2>
  )
}

interface Person {
  /** ID da conta (users/{uid}). */
  uid: string
  /** Nome no perfil ('' se ainda é só o email). */
  name: string
  photo: string | null
}

function Row({
  email,
  person,
  sub,
  children,
}: {
  email: string
  person?: Person
  sub?: string
  children: ReactNode
}) {
  return (
    <div className="flex min-h-14 items-center gap-3 border-t border-line px-3 first:border-t-0">
      <Avatar name={person?.name || email} photo={person?.photo} className="size-9 text-[14px]" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{email}</span>
        {sub && <span className="block truncate text-[12px] text-tx3">{sub}</span>}
        {person && <UidButton uid={person.uid} />}
      </span>
      {children}
    </div>
  )
}

/** "ID 7fK2…xQ9": toca para copiar o ID completo (só os admins veem). */
function UidButton({ uid }: { uid: string }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 1800)
    return () => clearTimeout(t)
  }, [copied])
  const short = uid.length > 10 ? `${uid.slice(0, 4)}…${uid.slice(-3)}` : uid
  return (
    <button
      type="button"
      title={uid}
      aria-label={copied ? 'ID copiado' : `Copiar o ID ${uid}`}
      onClick={async () => setCopied(await copyText(uid))}
      className="mt-0.5 inline-flex min-h-6 items-center gap-1 rounded font-mono text-[11px] text-tx3 hover:text-tx2"
    >
      {copied ? <Check size={12} aria-hidden /> : <Copy size={12} aria-hidden />}
      {copied ? 'ID copiado' : `ID ${short}`}
    </button>
  )
}
