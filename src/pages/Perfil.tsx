import {
  Ban,
  Check,
  Copy,
  ExternalLink,
  Smartphone,
  BookOpen,
  ChevronRight,
  Download,
  KeyRound,
  Share,
  ShieldCheck,
  Library,
  LogOut,
  MessageSquare,
  Pencil,
  Phone,
  Trophy,
  Users,
  type LucideIcon,
  type LucideProps,
} from 'lucide-react'
import { useEffect, useState, type ComponentType, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '../auth/context'
import { Button } from '../components/Button'
import { Segmented } from '../components/Segmented'
import { Sheet } from '../components/Sheet'
import { CoffeeIcon } from '../components/CoffeeIcon'
import { cachedApoio, loadApoio, saveApoio, type Apoio } from '../lib/apoio'
import { copyText } from '../lib/share'
import { ImageSheet } from '../components/ImageSheet'
import { Avatar, Badge, Banner, Bar, ClubBadge, Field } from '../components/ui'
import { PasswordField } from '../components/PasswordField'
import { authErrorMessage } from '../auth/errors'
import { changePassword, usesPassword } from '../lib/account'
import { hasWeakPassword, passwordOk } from '../lib/password'
import { useUserData } from '../data/context'
import { useTrades } from '../data/tradesContext'
import { useOnline } from '../components/useOnline'
import { contactHrefFor } from '../lib/contact'
import { usePendingRequests } from '../data/usePendingRequests'
import { useAlbums } from '../data/useAlbums'
import { albumBadge, progress, type Album, type Progress } from '../lib/album'
import { useInstall } from '../lib/install'
import { useAchievements } from '../data/useAchievements'
import { visibleAchievements } from '../lib/stats'
import { useThemePref, type ThemePref } from '../lib/theme'
import { reportError } from '../lib/status'
import { AVATAR_SPEC } from '../lib/image'
import { shortName } from '../lib/trades'
import { formatPhone, groupPhone, isMobile, phoneDigits, phoneError } from '../lib/whatsapp'

export function Perfil() {
  const { user, isAdmin, signOut } = useAuth()
  const requests = usePendingRequests()
  const { album, profile } = useUserData()
  const ach = visibleAchievements(useAchievements())
  const achDone = ach.filter((a) => a.done).length
  const [editOpen, setEditOpen] = useState(false)

  return (
    <section className="flex flex-col gap-6 md:max-w-2xl">
      <div className="flex items-center gap-4 pt-2">
        <Avatar name={profile.displayName} photo={profile.photo} className="size-14 text-[22px]" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-d text-[24px] leading-tight font-bold uppercase">
            {profile.displayName}
          </h1>
          <p className="truncate text-[12px] text-tx2">{user?.email}</p>
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="-ml-1 mt-0.5 flex h-8 items-center gap-1 rounded px-1 text-[13px] font-bold text-pri"
          >
            <Pencil size={14} aria-hidden /> Editar perfil
          </button>
        </div>
        {isAdmin && <Badge>Admin</Badge>}
      </div>

      {editOpen && <EditarPerfil onClose={() => setEditOpen(false)} />}

      <MinhasCadernetas />

      <div>
        <SectionTitle>Conquistas</SectionTitle>
        <div className="rounded-lg border border-line bg-s1">
          <Item
            to="/conquistas"
            icon={Trophy}
            title={album ? `${achDone} de ${ach.length} feitas` : 'Conquistas'}
            sub="Clubes, séries e caderneta completos"
          />
        </div>
      </div>

      {isAdmin && (
        <div>
          <SectionTitle>Administração</SectionTitle>
          <div className="rounded-lg border border-line bg-s1">
            <Item
              to="/admin/cadernetas"
              icon={Library}
              title="Editor de cadernetas"
              sub="Criar, publicar e duplicar cadernetas"
            />
            <Item
              to="/admin/convidados"
              icon={Users}
              title="Convidados"
              sub={
                requests > 0
                  ? `${requests} ${requests === 1 ? 'pedido' : 'pedidos'} de acesso por responder`
                  : 'Quem pode entrar na app'
              }
              count={requests}
            />
          </div>
        </div>
      )}

      <TrocasPrivacidade />

      <Aspeto />

      {user && usesPassword(user) && <Conta />}

      <div>
        <SectionTitle>App e dados</SectionTitle>
        <div className="rounded-lg border border-line bg-s1">
          <InstalarApp />
          <Item
            to="/privacidade"
            icon={ShieldCheck}
            title="Privacidade e dados"
            sub="O que guardamos, exportar dados, eliminar conta"
          />
          <Item
            to={contactHrefFor(
              'Feedback',
              'Escreve aqui a tua ideia, o erro que encontraste ou a tua dúvida.',
              { name: profile.displayName, email: user?.email, uid: user?.uid, album: album?.name },
            )}
            icon={MessageSquare}
            title="Enviar feedback"
            sub="Ideias, erros ou dúvidas, por email"
          />
        </div>
      </div>

      <PagaMeUma />

      <Button onClick={signOut}>
        <LogOut size={18} /> Terminar sessão
      </Button>
    </section>
  )
}

/** "Paga-me um café": contribuir para o trabalho do Hugo, por MB WAY (só copiar) ou Revolut. */
function PagaMeUma() {
  const [open, setOpen] = useState(false)
  // Pede os dados logo ao abrir o Perfil, para a folha já os ter quando se toca.
  useEffect(() => {
    loadApoio().catch(() => {})
  }, [])
  return (
    <div>
      <SectionTitle>Apoiar</SectionTitle>
      <div className="rounded-lg border border-line bg-s1">
        <Item
          onClick={() => setOpen(true)}
          icon={CoffeeIcon}
          title="Paga-me um café"
          sub="Gostas da app? Contribui por MB WAY ou Revolut"
        />
      </div>
      {open && <PagaMeUmaSheet onClose={() => setOpen(false)} />}
    </div>
  )
}

function PagaMeUmaSheet({ onClose }: { onClose: () => void }) {
  const { isAdmin } = useAuth()
  const [editing, setEditing] = useState(false)
  const [apoio, setApoio] = useState<Apoio | null>(cachedApoio)
  const [failed, setFailed] = useState(false)
  const [copied, setCopied] = useState<'ok' | 'err' | null>(null)
  useEffect(() => {
    loadApoio()
      .then(setApoio)
      .catch((err) => {
        reportError('Paga-me um café', err)
        setFailed(true)
      })
  }, [])

  async function copy() {
    if (!apoio?.mbway) return
    setCopied((await copyText(apoio.mbway)) ? 'ok' : 'err')
  }

  return (
    <Sheet open onClose={onClose} title="Paga-me um café">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <span className="grid size-16 shrink-0 place-items-center rounded-lg border border-amber/30 bg-amber/10 text-amber">
            <CoffeeIcon size={40} aria-hidden />
          </span>
          <p className="text-[13px] text-tx2">
            A Caderneta FC é grátis e sem anúncios. Se gostas da app paga-me um café, contribui com
            qualquer valor. Não é obrigatório.
          </p>
        </div>

        {!apoio && !failed && (
          <div role="status" className="flex flex-col gap-4">
            <span className="sr-only">A carregar…</span>
            <div className="h-[146px] animate-pulse rounded-lg border border-line bg-s2" />
            <div className="h-14 animate-pulse rounded-lg border border-line bg-s2" />
          </div>
        )}

        {failed && (
          <p
            role="alert"
            className="rounded border border-red/35 bg-red/10 p-3 text-[13px] text-red"
          >
            Não foi possível carregar os dados. Tenta outra vez daqui a pouco.
          </p>
        )}

        {apoio?.mbway && (
          <div className="rounded-lg border border-line bg-s1 p-3.5">
            <div className="mb-3 flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-[10px] border border-line bg-s2 text-tx2">
                <Smartphone size={18} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">MB WAY</span>
                <span className="block text-[12px] text-tx2">
                  Copia o número e cola-o na app do banco, em MB WAY › Enviar dinheiro.
                </span>
              </span>
            </div>
            <Button variant={copied === 'ok' ? 'sec' : 'pri'} onClick={copy}>
              {copied === 'ok' ? (
                <>
                  <Check size={18} aria-hidden /> Número copiado
                </>
              ) : (
                <>
                  <Copy size={18} aria-hidden /> Copiar número MB WAY
                </>
              )}
            </Button>
            <p aria-live="polite" className="mt-3 text-[12px] text-tx2">
              {copied === 'ok'
                ? 'Já está na área de transferência. Obrigado!'
                : copied === 'err'
                  ? 'O browser não deixou copiar. Tenta outra vez ou usa o Revolut.'
                  : ''}
            </p>
          </div>
        )}

        {apoio?.revolut && (
          <a
            href={`https://revolut.me/${encodeURIComponent(apoio.revolut)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-14 items-center gap-3 rounded-lg border border-line bg-s1 px-3.5 py-2.5"
          >
            <span className="grid size-9 place-items-center rounded-[10px] border border-line bg-s2 text-tx2">
              <ExternalLink size={18} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">Revolut</span>
              <span className="block text-[12px] text-tx2">
                @{apoio.revolut} · abre a app do Revolut
              </span>
            </span>
            <ChevronRight size={18} className="text-tx3" aria-hidden />
          </a>
        )}

        {apoio && !apoio.mbway && !apoio.revolut && !isAdmin && (
          <p className="text-[13px] text-tx2">
            Ainda não há forma de contribuir. Obrigado na mesma!
          </p>
        )}

        {isAdmin &&
          apoio &&
          (editing ? (
            <ApoioForm
              initial={apoio}
              onDone={(a) => {
                if (a) setApoio(a)
                setEditing(false)
              }}
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="-ml-1 flex h-8 items-center gap-1 self-start rounded px-1 text-[13px] font-bold text-pri"
            >
              <Pencil size={14} aria-hidden /> Editar MB WAY e Revolut (só admins)
            </button>
          ))}
      </div>
    </Sheet>
  )
}

/** Admin: número MB WAY e Revolut, guardados em config/apoio (fora do código). */
function ApoioForm({ initial, onDone }: { initial: Apoio; onDone: (a?: Apoio) => void }) {
  const online = useOnline()
  const [mbway, setMbway] = useState(initial.mbway ?? '')
  const [revolut, setRevolut] = useState(initial.revolut ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const digits = mbway.replace(/\D/g, '')

  async function save(e: FormEvent) {
    e.preventDefault()
    if (digits && !/^9\d{8}$/.test(digits))
      return setError(
        'O número MB WAY tem de ser um telemóvel português (9 dígitos, começa por 9).',
      )
    if (revolut && !/^@?[A-Za-z0-9._-]{1,40}$/.test(revolut.trim()))
      return setError('O nome do Revolut só pode ter letras, números, ponto, hífen e _.')
    setBusy(true)
    setError(null)
    const next = { mbway: digits, revolut: revolut.trim().replace(/^@/, '') }
    try {
      await saveApoio(next)
      onDone(next)
    } catch (err) {
      reportError('Paga-me um café', err)
      setError('Não foi possível guardar. Tenta outra vez.')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-4 rounded-lg border border-line bg-s1 p-3.5">
      <Field
        label="Número MB WAY"
        inputMode="numeric"
        autoComplete="off"
        value={mbway}
        onChange={(e) => setMbway(e.target.value)}
        hint="Os convidados só o podem copiar; não aparece no ecrã."
      />
      <Field
        label="Revolut"
        autoComplete="off"
        value={revolut}
        onChange={(e) => setRevolut(e.target.value)}
        placeholder="@nome"
        hint="Nome do revolut.me. Deixa vazio para esconder."
      />
      {error && (
        <p role="alert" className="rounded border border-red/35 bg-red/10 p-3 text-[13px] text-red">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button onClick={() => onDone()}>Cancelar</Button>
        <Button type="submit" variant="pri" disabled={busy || !online}>
          {busy ? 'A guardar…' : 'Guardar'}
        </Button>
      </div>
    </form>
  )
}

/** Conta de email: mudar a palavra-passe (com aviso se a atual for das antigas, fracas). */
function Conta() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const open = params.get('mudar') === 'palavra-passe'
  const weak = hasWeakPassword(user?.uid)
  const setOpen = (v: boolean) => setParams(v ? { mudar: 'palavra-passe' } : {}, { replace: !v })
  return (
    <div>
      <SectionTitle>Conta</SectionTitle>
      <div className="rounded-lg border border-line bg-s1">
        <Item
          onClick={() => setOpen(true)}
          icon={KeyRound}
          warn={weak}
          title="Mudar palavra-passe"
          sub={
            weak
              ? 'A tua palavra-passe é fraca: muda-a para uma mais segura'
              : 'Para entrares com email'
          }
        />
      </div>
      {open && <MudarPalavraPasse weak={weak} onClose={() => setOpen(false)} />}
    </div>
  )
}

function MudarPalavraPasse({ weak, onClose }: { weak: boolean; onClose: () => void }) {
  const { user } = useAuth()
  const { profile } = useUserData()
  const online = useOnline()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  async function save(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!passwordOk(next))
      return setError('A palavra-passe nova ainda não cumpre as regras: vê o que falta.')
    if (next === current) return setError('A palavra-passe nova tem de ser diferente da atual.')
    setBusy(true)
    try {
      await changePassword(user!, current, next)
      setDone(true)
    } catch (err) {
      const code = (err as { code?: string }).code
      setError(
        code === 'auth/wrong-password' || code === 'auth/invalid-credential'
          ? 'A palavra-passe atual não está certa.'
          : authErrorMessage(err),
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet open onClose={onClose} title="Mudar palavra-passe">
      {done ? (
        <div className="flex flex-col gap-4">
          <Banner tone="ok">Palavra-passe mudada. Da próxima vez, entra com a nova.</Banner>
          <Button variant="pri" onClick={onClose}>
            Fechar
          </Button>
        </div>
      ) : (
        <form onSubmit={save} className="flex flex-col gap-4">
          {weak && (
            <Banner tone="warn">
              A palavra-passe que usas é fraca para as regras novas. Continua a funcionar, mas
              recomendamos mudá-la.
            </Banner>
          )}
          {error && (
            <p
              role="alert"
              className="rounded border border-red/35 bg-red/10 p-3 text-[13px] text-red"
            >
              {error}
            </p>
          )}
          {/* Para os gestores de palavras-passe saberem de que conta é. */}
          <input type="email" autoComplete="username" value={user?.email ?? ''} readOnly hidden />
          <PasswordField
            label="Palavra-passe atual"
            autoComplete="current-password"
            required
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />
          <PasswordField
            label="Palavra-passe nova"
            autoComplete="new-password"
            required
            value={next}
            onChange={(e) => setNext(e.target.value)}
            rules
            personal={[user?.email ?? '', profile.displayName]}
          />
          <div className="flex gap-2">
            <Button type="button" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="pri" disabled={busy || !online || !current}>
              {busy ? 'A mudar…' : 'Mudar'}
            </Button>
          </div>
        </form>
      )}
    </Sheet>
  )
}

/** Tema claro ou escuro, só neste aparelho. */
function Aspeto() {
  const [pref, setPref] = useThemePref()
  return (
    <div>
      <SectionTitle>Aspeto</SectionTitle>
      <div className="rounded-lg border border-line bg-s1 p-4">
        <p id="tema-label" className="mb-2.5 font-semibold">
          Tema
        </p>
        <Segmented<ThemePref>
          value={pref}
          onChange={setPref}
          options={[
            { value: 'dark', label: 'Escuro' },
            { value: 'light', label: 'Claro' },
            { value: 'system', label: 'Sistema' },
          ]}
        />
        <p className="mt-3 text-[12px] text-tx2">
          {pref === 'system'
            ? 'Segue o modo claro ou escuro do aparelho.'
            : 'Fica guardado só neste aparelho.'}
        </p>
      </div>
    </div>
  )
}

/** Opt-in: aparecer (ou não) nas sugestões de troca dos outros convidados. */
function TrocasPrivacidade() {
  const { tradingEnabled, profile } = useUserData()
  const [waOpen, setWaOpen] = useState(false)
  const [blocksOpen, setBlocksOpen] = useState(false)
  const { setTradingEnabled, blocks } = useTrades()
  const { user } = useAuth()
  const mine = blocks.filter((b) => b.blocker === user?.uid)
  const online = useOnline()
  const [busy, setBusy] = useState(false)
  const toggle = () => {
    setBusy(true)
    setTradingEnabled(!tradingEnabled)
      .catch((err) => reportError('Trocas', err))
      .finally(() => setBusy(false))
  }
  return (
    <div>
      <SectionTitle>Trocas</SectionTitle>
      <div className="rounded-lg border border-line bg-s1">
        <button
          type="button"
          role="switch"
          aria-checked={tradingEnabled}
          disabled={busy || !online}
          onClick={toggle}
          className="flex min-h-14 w-full items-center gap-3 px-3.5 py-3 text-left disabled:opacity-60"
        >
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Aparecer nas sugestões de troca</span>
            <span className="block text-[12px] text-tx2">
              Os outros convidados veem os teus repetidos e o que te falta
            </span>
          </span>
          <span
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${tradingEnabled ? 'bg-pri' : 'bg-s3'}`}
          >
            <span
              className={`absolute top-1 size-5 rounded-full bg-white transition-[left] ${tradingEnabled ? 'left-6' : 'left-1'}`}
            />
          </span>
        </button>
        <button
          type="button"
          onClick={() => setWaOpen(true)}
          className="flex min-h-14 w-full items-center gap-3 border-t border-line px-3.5 py-2.5 text-left"
        >
          <span className="grid size-9 place-items-center rounded-[10px] border border-line bg-s2 text-tx2">
            <Phone size={18} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">WhatsApp para combinar trocas</span>
            <span className="block text-[12px] text-tx2">
              {profile.whatsapp
                ? `${formatPhone(profile.whatsapp)} · partilhado nas trocas combinadas`
                : 'Opcional, para maiores de 16 anos'}
            </span>
          </span>
          <ChevronRight size={18} className="text-tx3" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => setBlocksOpen(true)}
          className="flex min-h-14 w-full items-center gap-3 border-t border-line px-3.5 py-2.5 text-left"
        >
          <span className="grid size-9 place-items-center rounded-[10px] border border-line bg-s2 text-tx2">
            <Ban size={18} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Pessoas bloqueadas</span>
            <span className="block text-[12px] text-tx2">
              {mine.length === 0
                ? 'Ninguém. Bloqueia numa proposta recebida'
                : mine.length === 1
                  ? '1 pessoa não te pode propor trocas'
                  : `${mine.length} pessoas não te podem propor trocas`}
            </span>
          </span>
          <ChevronRight size={18} className="text-tx3" aria-hidden />
        </button>
      </div>
      {waOpen && <WhatsappSheet onClose={() => setWaOpen(false)} />}
      {blocksOpen && <BloqueadosSheet onClose={() => setBlocksOpen(false)} />}
    </div>
  )
}

/** Quem bloqueei nas trocas, com "Desbloquear". */
function BloqueadosSheet({ onClose }: { onClose: () => void }) {
  const { blocks, unblock } = useTrades()
  const { user } = useAuth()
  const online = useOnline()
  const [busy, setBusy] = useState<string | null>(null)
  const mine = blocks
    .filter((b) => b.blocker === user?.uid)
    .sort((a, b) => a.blockedName.localeCompare(b.blockedName, 'pt'))
  return (
    <Sheet open onClose={onClose} title="Pessoas bloqueadas">
      <div className="flex flex-col gap-3">
        <p className="text-[13px] text-tx2">
          Quem bloqueias deixa de te ver nas sugestões de troca e não te pode propor trocas (nem tu
          a essa pessoa). Para bloquear alguém, abre uma proposta dessa pessoa em Trocas ›
          Propostas.
        </p>
        {mine.length === 0 ? (
          <p className="rounded-lg border border-line bg-s1 px-3.5 py-4 text-center text-[13px] text-tx2">
            Não bloqueaste ninguém.
          </p>
        ) : (
          <ul className="rounded-lg border border-line bg-s1">
            {mine.map((b) => (
              <li
                key={b.blocked}
                className="flex min-h-14 items-center gap-3 border-t border-line px-3.5 py-2 first:border-t-0"
              >
                <Avatar name={b.blockedName} photo={null} />
                <span className="min-w-0 flex-1 truncate font-semibold">
                  {shortName(b.blockedName)}
                </span>
                <button
                  type="button"
                  disabled={!online || busy === b.blocked}
                  onClick={() => {
                    setBusy(b.blocked)
                    unblock(b.blocked)
                      .catch((err) => reportError('Não foi possível desbloquear', err))
                      .finally(() => setBusy(null))
                  }}
                  className="h-9 shrink-0 rounded border border-line bg-s2 px-3 text-[13px] font-bold disabled:opacity-50"
                >
                  {busy === b.blocked ? 'A desbloquear…' : 'Desbloquear'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Sheet>
  )
}

/** Telemóvel opcional para combinar trocas, com a declaração de 16+ e de responsabilidade. */
function WhatsappSheet({ onClose }: { onClose: () => void }) {
  const { profile, saveWhatsapp } = useUserData()
  const online = useOnline()
  const had = profile.whatsapp
  // Só os 9 dígitos do telemóvel (o +351 está fixo à frente do campo).
  const [value, setValue] = useState(had && had.startsWith('351') ? had.slice(3) : '')
  const [adult, setAdult] = useState(!!had)
  const [own, setOwn] = useState(!!had)
  const [busy, setBusy] = useState(false)
  const valid = isMobile(value)
  const error = phoneError(value)
  const save = (d: string | null) => {
    setBusy(true)
    saveWhatsapp(d)
      .then(onClose)
      .catch((err) => {
        reportError('Não foi possível guardar o WhatsApp', err)
        setBusy(false)
      })
  }
  const check = (checked: boolean, set: (v: boolean) => void, label: ReactNode) => (
    <label className="flex items-start gap-3 rounded-lg border border-line bg-s1 px-3 py-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => set(e.target.checked)}
        className="mt-0.5 size-5 shrink-0 accent-pri"
      />
      <span className="text-[13px]">{label}</span>
    </label>
  )

  return (
    <Sheet open onClose={onClose} title="WhatsApp para combinar trocas">
      <div className="flex flex-col gap-4">
        <p className="text-[13px] text-tx2">
          Com o WhatsApp ligado, ele é partilhado sozinho com quem tem uma troca combinada contigo
          (depois de aceite), para combinarem onde e quando trocam. O número nunca aparece nas
          sugestões nem a mais ninguém, e sai da troca quando ela acaba.
        </p>
        <label className="flex flex-col gap-1.5">
          <span className="text-[11px] font-bold tracking-wider text-tx3 uppercase">Telemóvel</span>
          <span
            className={`flex h-12 items-center rounded border bg-s1 ${error ? 'border-red' : 'border-line focus-within:border-pri'}`}
          >
            <span className="flex items-center gap-1.5 pl-3 text-[15px] text-tx2" aria-hidden>
              <FlagPT />
              +351
            </span>
            <input
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="912 345 678"
              aria-label="Telemóvel, 9 dígitos a começar por 9"
              aria-invalid={!!error}
              aria-describedby="wa-hint"
              value={groupPhone(value)}
              onChange={(e) => setValue(phoneDigits(e.target.value))}
              className="h-full w-full min-w-0 bg-transparent px-2 text-[15px] text-tx outline-none placeholder:text-tx3"
            />
          </span>
          <span
            id="wa-hint"
            className={`text-[12px] ${error ? 'font-semibold text-red' : 'text-tx3'}`}
          >
            {error || 'Telemóvel português: 9 dígitos a começar por 9.'}
          </span>
        </label>
        {check(adult, setAdult, <b>Tenho 16 anos ou mais.</b>)}
        {check(
          own,
          setOwn,
          <>
            Percebo que a troca é combinada e feita <b>por mim e pela outra pessoa</b>, sob a nossa
            responsabilidade. A Caderneta FC não acompanha os encontros: combina num sítio público.
          </>,
        )}
        <div className="flex gap-2">
          <Button onClick={onClose}>Cancelar</Button>
          <Button
            variant="pri"
            disabled={busy || !online || !adult || !own || !valid}
            onClick={() => save(`351${value}`)}
          >
            Guardar
          </Button>
        </div>
        {had && (
          <Button variant="ghost" disabled={busy || !online} onClick={() => save(null)}>
            Remover o meu WhatsApp
          </Button>
        )}
      </div>
    </Sheet>
  )
}

/** Bandeira de Portugal (desenhada, porque as bandeiras em emoji não aparecem no Windows). */
function FlagPT() {
  return (
    <svg viewBox="0 0 30 20" className="h-4 w-6 shrink-0 overflow-hidden rounded-[3px]">
      <rect width="12" height="20" fill="#046a38" />
      <rect x="12" width="18" height="20" fill="#da291c" />
      <circle cx="12" cy="10" r="4.6" fill="none" stroke="#ffe900" strokeWidth="1.4" />
      <path
        d="M9.8 7.4h4.4v3.4a2.2 2.2 0 0 1-4.4 0z"
        fill="#fff"
        stroke="#da291c"
        strokeWidth=".8"
      />
    </svg>
  )
}

function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between">
      <h2 className="text-[11px] font-bold tracking-wider text-tx3 uppercase">{children}</h2>
      {action}
    </div>
  )
}

function Item({
  to,
  onClick,
  icon: Icon,
  title,
  sub,
  count = 0,
  warn = false,
}: {
  to?: string
  onClick?: () => void
  /** Ícone em âmbar: há uma coisa a tratar. */
  warn?: boolean
  icon: LucideIcon | ComponentType<LucideProps>
  title: string
  sub?: string
  /** Pastilha com o número de coisas por responder. */
  count?: number
}) {
  const cls = 'flex min-h-14 items-center gap-3 border-t border-line px-3.5 py-2.5 first:border-t-0'
  const content = (
    <>
      <span
        className={`grid size-9 place-items-center rounded-[10px] border ${warn ? 'border-amber/40 bg-amber/14 text-amber' : 'border-line bg-s2 text-tx2'}`}
      >
        <Icon size={18} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        {sub && <span className="block text-[12px] text-tx2">{sub}</span>}
      </span>
      {count > 0 && (
        <span
          aria-hidden
          className="grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1.5 text-[12px] font-bold text-on-gold"
        >
          {count}
        </span>
      )}
      <ChevronRight size={18} className="text-tx3" aria-hidden />
    </>
  )
  // Os contactos (mailto:) abrem a app de email; o resto navega dentro da app.
  if (!to)
    return (
      <button type="button" onClick={onClick} className={`${cls} w-full text-left`}>
        {content}
      </button>
    )
  return to.startsWith('mailto:') ? (
    <a href={to} className={cls}>
      {content}
    </a>
  ) : (
    <Link to={to} className={cls}>
      {content}
    </Link>
  )
}

interface Row {
  a: Album
  p: Progress
  closed: boolean
  active: boolean
}

/** Todas as cadernetas que comecei: ativa, em curso, completas e fechadas. */
function MinhasCadernetas() {
  const { album, activeAlbumId, collections, startAlbum, setCollectionStatus } = useUserData()
  const navigate = useNavigate()
  const ids = Object.keys(collections)
  const needCatalog = ids.some((id) => id !== activeAlbumId)
  const { albums } = useAlbums(needCatalog)
  const [open, setOpen] = useState<Row | null>(null)

  const byId = new Map<string, Album>()
  for (const a of albums ?? []) byId.set(a.id, a)
  if (album) byId.set(album.id, album)
  const rows: Row[] = ids
    .map((id) => byId.get(id))
    .filter((a): a is Album => !!a)
    .map((a) => ({
      a,
      p: progress(a.stickers, collections[a.id].counts),
      closed: collections[a.id].status === 'closed',
      active: a.id === activeAlbumId,
    }))
    .sort(
      (x, y) =>
        Number(y.active) - Number(x.active) ||
        Number(x.closed) - Number(y.closed) ||
        y.p.pct - x.p.pct,
    )

  return (
    <div>
      <SectionTitle
        action={
          <Link to="/cadernetas" className="text-[13px] font-bold text-pri">
            + Adicionar
          </Link>
        }
      >
        As minhas cadernetas
      </SectionTitle>
      <div className="rounded-lg border border-line bg-s1">
        {rows.length === 0 && !(needCatalog && !albums) && (
          <Item to="/cadernetas" icon={BookOpen} title="Escolher caderneta" />
        )}
        {needCatalog && !albums && <div className="h-14 animate-pulse" />}
        {rows.map((r) => (
          <button
            key={r.a.id}
            type="button"
            onClick={() => setOpen(r)}
            className="flex min-h-14 w-full items-center gap-3 border-t border-line px-3.5 py-3 text-left first:border-t-0"
          >
            <ClubBadge fit label={albumBadge(r.a)} image={r.a.icon} accent={r.active} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{r.a.name}</p>
              {r.p.pct === 100 ? (
                <p className="text-[12px] text-gold">Completa</p>
              ) : (
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="flex-1">
                    <Bar pct={r.p.pct} />
                  </div>
                  <span className="font-d text-[15px] font-bold text-tx2">{r.p.pct}%</span>
                </div>
              )}
            </div>
            {r.active ? (
              <Badge tone="pri">Ativa</Badge>
            ) : r.closed ? (
              <Badge>Fechada</Badge>
            ) : (
              <ChevronRight size={18} className="text-tx3" />
            )}
          </button>
        ))}
      </div>

      <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.a.name}>
        {open && (
          <div className="flex flex-col gap-2">
            <p className="mb-2 text-tx2">
              {open.p.have} de {open.p.total} cromos ({open.p.pct}%) · {open.p.dups} repetidos.
              {open.closed &&
                ' Está fechada: não conta para as trocas e fica no fim da lista. Podes reabri-la quando quiseres.'}
            </p>
            {open.active ? (
              <Button variant="pri" onClick={() => navigate('/caderneta')}>
                Abrir caderneta
              </Button>
            ) : (
              <Button
                variant="pri"
                onClick={() => {
                  startAlbum(open.a.id)
                  setOpen(null)
                  navigate('/')
                }}
              >
                Passar a ativa
              </Button>
            )}
            {open.closed ? (
              <Button
                onClick={() => {
                  setCollectionStatus(open.a.id, 'active')
                  setOpen(null)
                }}
              >
                Reabrir
              </Button>
            ) : (
              !open.active && (
                <Button
                  onClick={() => {
                    setCollectionStatus(open.a.id, 'closed')
                    setOpen(null)
                  }}
                >
                  Fechar caderneta
                </Button>
              )
            )}
            {open.active && (
              <p className="text-center text-[12px] text-tx3">
                Para fechar esta caderneta, passa primeiro outra a ativa.
              </p>
            )}
          </div>
        )}
      </Sheet>
    </div>
  )
}

/** Instalar como app (PWA): botão no Chrome/Edge/Android, instruções no iPhone. */
function InstalarApp() {
  const state = useInstall()
  const [iosHelp, setIosHelp] = useState(false)
  if (state.kind === 'installed' || state.kind === 'unavailable') return null
  return (
    <>
      <button
        type="button"
        onClick={() => (state.kind === 'prompt' ? state.install() : setIosHelp(true))}
        className="flex min-h-14 w-full items-center gap-3 px-3.5 py-2.5 text-left"
      >
        <span className="grid size-9 place-items-center rounded-[10px] border border-pri/35 bg-pri/10 text-pri">
          <Download size={18} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Instalar a app</span>
          <span className="block text-[12px] text-tx2">
            Abre como uma app, em ecrã inteiro, e funciona sem rede
          </span>
        </span>
        <ChevronRight size={18} className="text-tx3" aria-hidden />
      </button>
      <Sheet open={iosHelp} onClose={() => setIosHelp(false)} title="Instalar no iPhone">
        <ol className="flex list-decimal flex-col gap-2 pl-5 text-[14px]">
          <li>Abre a app no Safari.</li>
          <li>
            Toca em <Share size={15} className="inline align-[-2px]" aria-label="Partilhar" />{' '}
            <b>Partilhar</b>, em baixo.
          </li>
          <li>
            Escolhe <b>Adicionar ao ecrã principal</b> e depois <b>Adicionar</b>.
          </li>
        </ol>
        <p className="mt-4 text-[13px] text-tx2">
          O ícone da Caderneta FC fica no ecrã principal, como as outras apps.
        </p>
      </Sheet>
    </>
  )
}

/** Editar nome e foto (contas Google e de email). A foto fica no perfil, em data URL. */
function EditarPerfil({ onClose }: { onClose: () => void }) {
  const { user } = useAuth()
  const { profile, saveProfile } = useUserData()
  const [name, setName] = useState(profile.displayName.slice(0, 40))
  const [photo, setPhoto] = useState(profile.photo)
  const [photoOpen, setPhotoOpen] = useState(false)
  const accountPhoto = user?.photoURL ?? null
  const trimmed = name.trim()

  return (
    <Sheet open onClose={onClose} title="Editar perfil">
      <div className="flex flex-col gap-4">
        <div>
          <span className="text-[11px] font-bold tracking-wider text-tx3 uppercase">Foto</span>
          <button
            type="button"
            onClick={() => setPhotoOpen(true)}
            className="mt-1.5 flex h-16 w-full items-center gap-3 rounded border border-line bg-s1 px-3 text-left focus:border-pri"
          >
            <Avatar name={trimmed} photo={photo} className="size-11 text-[17px]" />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">
                {!photo
                  ? 'Sem foto (iniciais)'
                  : photo === accountPhoto
                    ? 'Foto da conta Google'
                    : 'Foto escolhida'}
              </span>
              <span className="block text-[12px] text-tx2">
                Aparece no Perfil e nas sugestões de troca
              </span>
            </span>
            <span className="text-[13px] font-bold text-pri">Mudar</span>
          </button>
        </div>
        <Field
          label="Nome"
          value={name}
          maxLength={40}
          autoComplete="name"
          onChange={(e) => setName(e.target.value)}
        />
        <p className="-mt-2 text-[12px] text-tx3">
          É o nome que os outros convidados veem nas trocas.
        </p>
        <div className="flex gap-2">
          <Button onClick={onClose}>Cancelar</Button>
          <Button
            variant="pri"
            disabled={!trimmed}
            onClick={() => {
              saveProfile({ displayName: trimmed, photo })
              onClose()
            }}
          >
            Guardar
          </Button>
        </div>
      </div>
      {photoOpen && (
        <ImageSheet
          title="Foto de perfil"
          spec={AVATAR_SPEC}
          value={photo}
          preview={(img) => <Avatar name={trimmed} photo={img} className="size-16 text-[22px]" />}
          hint="Qualquer foto serve: escolhes a parte que fica e a app reduz para 160 px (até 16 KB)."
          extra={(set, img) =>
            accountPhoto && img !== accountPhoto ? (
              <Button variant="ghost" onClick={() => set(accountPhoto)}>
                Usar a foto da conta Google
              </Button>
            ) : null
          }
          onApply={setPhoto}
          onClose={() => setPhotoOpen(false)}
        />
      )}
    </Sheet>
  )
}
