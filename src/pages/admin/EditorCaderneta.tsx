import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore'
import { AlertTriangle, CircleAlert } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useBlocker, useNavigate, useParams } from 'react-router'
import { Button } from '../../components/Button'
import { Segmented } from '../../components/Segmented'
import { Sheet } from '../../components/Sheet'
import { ImageSheet } from '../../components/ImageSheet'
import { Banner, ClubBadge, Field, TopBar } from '../../components/ui'
import { LOGO_SPEC } from '../../lib/image'
import {
  albumBadge,
  BADGE_MAX,
  emptyAlbum,
  finalizeAlbum,
  newAlbumId,
  splitLogos,
  STATUS_LABEL,
  toAlbum,
  validateAlbum,
  type AlbumData,
  type AlbumStatus,
} from '../../lib/album'
import { db } from '../../lib/firebase'
import { logosRef, readLogos } from '../../data/logos'
import { EditorCromos } from './EditorCromos'
import { EditorEspeciais } from './EditorEspeciais'
import { EditorSeccoes } from './EditorSeccoes'
import { reportError } from '../../lib/status'

type Tab = 'info' | 'sections' | 'stickers' | 'specials'
export type Update = (fn: (a: AlbumData) => AlbumData) => void

/** Editor de uma caderneta. Edita uma cópia local e grava o documento inteiro de uma vez. */
export function EditorCaderneta() {
  const { id: routeId } = useParams()
  const navigate = useNavigate()
  const isNew = routeId === 'nova'

  const [albumId, setAlbumId] = useState<string | null>(isNew ? null : routeId!)
  const [album, setAlbum] = useState<AlbumData | null>(isNew ? emptyAlbum() : null)
  const [savedJson, setSavedJson] = useState(() => (isNew ? JSON.stringify(emptyAlbum()) : ''))
  const [loadError, setLoadError] = useState(false)
  const [tab, setTab] = useState<Tab>(isNew ? 'info' : 'sections')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const [issuesOpen, setIssuesOpen] = useState(false)
  const [publishOpen, setPublishOpen] = useState(false)

  useEffect(() => {
    if (isNew) return
    Promise.all([
      getDoc(doc(db, 'albums', routeId!)),
      // Os logos vivem num documento à parte (pode ainda não existir).
      getDoc(logosRef(routeId!)).catch((err) => {
        reportError('Logos', err)
        return null
      }),
    ])
      .then(([snap, logosSnap]) => {
        if (!snap.exists()) return setLoadError(true)
        const { id: _id, ...rest } = toAlbum(snap.id, snap.data() as AlbumData)
        const data = { ...rest, logos: readLogos(logosSnap?.data()) }
        setAlbum(data)
        setSavedJson(JSON.stringify(data))
      })
      .catch((err) => {
        reportError(err)
        setLoadError(true)
      })
  }, [isNew, routeId])

  const update = useCallback<Update>((fn) => setAlbum((a) => (a ? fn(a) : a)), [])
  const dirty = !!album && JSON.stringify(album) !== savedJson
  const issues = useMemo(() => (album ? validateAlbum(album) : []), [album])
  const errors = issues.filter((i) => i.level === 'error')
  const warnings = issues.filter((i) => i.level === 'warning')

  // Avisa antes de sair com alterações por gravar.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && currentLocation.pathname !== nextLocation.pathname && !busy,
  )
  useEffect(() => {
    if (!dirty) return
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', onUnload)
    return () => window.removeEventListener('beforeunload', onUnload)
  }, [dirty])

  async function save(status?: AlbumStatus) {
    if (!album) return
    if (!album.name.trim()) {
      setTab('info')
      setMessage({ tone: 'error', text: 'Dá um nome à caderneta antes de gravar.' })
      return
    }
    setBusy(true)
    setMessage(null)
    const id = albumId ?? newAlbumId(`${album.name} ${album.season}`)
    const final = finalizeAlbum({
      ...album,
      status: status ?? album.status,
      version: album.version + 1,
    })
    const { data: albumDoc, logos } = splitLogos(final)
    const data = { ...albumDoc, logos }
    const savedLogos = savedJson ? JSON.stringify(JSON.parse(savedJson).logos ?? {}) : '{}'
    try {
      // Caderneta e logos gravam juntos; os logos só se escrevem quando mudaram.
      const batch = writeBatch(db)
      batch.set(doc(db, 'albums', id), { ...albumDoc, updatedAt: serverTimestamp() })
      if (JSON.stringify(logos) !== savedLogos) batch.set(logosRef(id), logos)
      await batch.commit()
      setAlbum(data)
      setSavedJson(JSON.stringify(data))
      setMessage({
        tone: 'ok',
        text:
          status === 'published' && album.status !== 'published'
            ? 'Publicada! Os convidados já a podem escolher.'
            : 'Alterações gravadas.',
      })
      if (!albumId) {
        setAlbumId(id)
        navigate(`/admin/cadernetas/${id}`, { replace: true })
      }
    } catch (err) {
      reportError(err)
      setMessage({
        tone: 'error',
        text: 'Não foi possível gravar. Verifica a rede e tenta outra vez.',
      })
    } finally {
      setBusy(false)
    }
  }

  function publish() {
    if (errors.length) return setIssuesOpen(true)
    if (warnings.length) return setPublishOpen(true)
    save('published')
  }

  if (loadError) {
    return (
      <main className="mx-auto max-w-xl px-4">
        <TopBar title="Editor" back="/admin/cadernetas" />
        <div className="mt-4">
          <Banner tone="error">Esta caderneta não existe ou não foi possível carregá-la.</Banner>
        </div>
      </main>
    )
  }

  if (!album) {
    return (
      <main className="mx-auto max-w-xl animate-pulse px-4">
        <TopBar title="Editor" back="/admin/cadernetas" />
        <div className="mt-4 h-11 rounded bg-s1" />
        <div className="mt-4 h-64 rounded-lg bg-s1" />
      </main>
    )
  }

  const published = album.status === 'published'
  const statusLine = dirty
    ? 'Alterações por gravar'
    : `${STATUS_LABEL[album.status]}${album.version ? ` · v${album.version}` : ''}`

  return (
    <main className="mx-auto min-h-dvh max-w-xl px-4 pb-32">
      <TopBar
        title={album.name || 'Nova caderneta'}
        subtitle={<span className={dirty ? 'text-amber' : 'text-tx2'}>{statusLine}</span>}
        back="/admin/cadernetas"
        right={
          published ? null : (
            <button
              type="button"
              onClick={publish}
              disabled={busy}
              className={`h-9 rounded px-3 text-[13px] font-bold ${errors.length ? 'bg-s2 text-tx2' : 'bg-pri text-on-pri'}`}
            >
              Publicar
            </button>
          )
        }
      />

      <Segmented
        className="mt-2"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'info', label: 'Info' },
          { value: 'sections', label: 'Secções' },
          { value: 'stickers', label: 'Cromos' },
          { value: 'specials', label: 'Especiais' },
        ]}
      />

      {issues.length > 0 && (
        <div className="mt-3">
          <Banner
            tone={errors.length ? 'error' : 'warn'}
            icon={
              errors.length ? (
                <CircleAlert size={16} className="text-red" />
              ) : (
                <AlertTriangle size={16} className="text-amber" />
              )
            }
            onClick={() => setIssuesOpen(true)}
          >
            <b>
              {errors.length > 0 &&
                `${errors.length} erro${errors.length > 1 ? 's' : ''}${warnings.length ? ' e ' : ''}`}
              {warnings.length > 0 && `${warnings.length} aviso${warnings.length > 1 ? 's' : ''}`}
              {published ? '' : ' antes de publicar'}
            </b>
            <br />
            <span className="text-tx2">{issues[0].message}</span>
          </Banner>
        </div>
      )}

      {message && (
        <div className="mt-3">
          <Banner tone={message.tone}>{message.text}</Banner>
        </div>
      )}

      <div className="mt-4">
        {tab === 'info' && <InfoTab album={album} update={update} />}
        {tab === 'sections' && <EditorSeccoes album={album} update={update} />}
        {tab === 'stickers' && <EditorCromos album={album} update={update} />}
        {tab === 'specials' && <EditorEspeciais album={album} update={update} />}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-10 mx-auto max-w-xl border-t border-line bg-bg/95 px-4 pt-3 pb-[max(env(safe-area-inset-bottom),16px)]">
        <Button variant={dirty ? 'pri' : 'sec'} disabled={!dirty || busy} onClick={() => save()}>
          {busy
            ? 'A gravar…'
            : dirty
              ? published
                ? 'Gravar (fica visível para todos)'
                : 'Gravar rascunho'
              : 'Tudo gravado'}
        </Button>
      </div>

      <Sheet open={issuesOpen} onClose={() => setIssuesOpen(false)} title="Erros e avisos">
        {errors.length > 0 && (
          <p className="mb-3 text-[13px] text-tx2">
            Corrige os erros para poder publicar. Os avisos deixam publicar.
          </p>
        )}
        <ul className="flex flex-col gap-2">
          {issues.map((i, k) => (
            <li key={k} className="flex items-start gap-2 text-[14px]">
              {i.level === 'error' ? (
                <CircleAlert size={16} className="mt-0.5 shrink-0 text-red" />
              ) : (
                <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber" />
              )}
              {i.message}
            </li>
          ))}
        </ul>
      </Sheet>

      <Sheet open={publishOpen} onClose={() => setPublishOpen(false)} title="Publicar com avisos?">
        <ul className="mb-4 flex flex-col gap-1.5 text-[14px] text-tx2">
          {warnings.map((w, k) => (
            <li key={k}>• {w.message}</li>
          ))}
        </ul>
        <p className="mb-4 text-[13px] text-tx2">
          Depois de publicar, todos os convidados a podem escolher. Podes continuar a corrigir.
        </p>
        <div className="flex gap-2">
          <Button onClick={() => setPublishOpen(false)}>Voltar</Button>
          <Button
            variant="pri"
            onClick={() => {
              setPublishOpen(false)
              save('published')
            }}
          >
            Publicar
          </Button>
        </div>
      </Sheet>

      <Sheet
        open={blocker.state === 'blocked'}
        onClose={() => blocker.reset?.()}
        title="Sair sem gravar?"
      >
        <p className="mb-4 text-[13px] text-tx2">As alterações que não gravaste perdem-se.</p>
        <div className="flex gap-2">
          <Button onClick={() => blocker.reset?.()}>Ficar</Button>
          <Button variant="danger" onClick={() => blocker.proceed?.()}>
            Sair
          </Button>
        </div>
      </Sheet>
    </main>
  )
}

function InfoTab({ album, update }: { album: AlbumData; update: Update }) {
  const specials = album.stickers.filter((s) => s.type).length
  const [imageOpen, setImageOpen] = useState(false)
  return (
    <div className="flex flex-col gap-4">
      <div>
        <span className="text-[11px] font-bold tracking-wider text-tx3 uppercase">Imagem</span>
        <button
          type="button"
          onClick={() => setImageOpen(true)}
          className="mt-1.5 flex h-16 w-full items-center gap-3 rounded border border-line bg-s1 px-3 text-left focus:border-pri"
        >
          <ClubBadge
            fit
            label={albumBadge(album)}
            image={album.icon}
            accent
            className="size-11 text-[15px]"
          />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">
              {album.icon
                ? 'Imagem da caderneta'
                : `${album.badge?.trim() ? 'Texto' : 'Texto automático'} “${albumBadge(album)}”`}
            </span>
            <span className="block text-[12px] text-tx2">
              Aparece no topo da app e nas listas de cadernetas
            </span>
          </span>
          <span className="text-[13px] font-bold text-pri">
            {album.icon ? 'Mudar' : 'Escolher'}
          </span>
        </button>
        {imageOpen && (
          <ImageSheet
            title="Imagem da caderneta"
            spec={LOGO_SPEC}
            value={album.icon ?? null}
            preview={(img) => (
              <ClubBadge
                fit
                label={albumBadge(album)}
                image={img}
                accent
                className="size-16 shrink-0 text-[20px]"
              />
            )}
            hint="Ideal: PNG quadrado de 512×512 px com fundo transparente e 8% de margem. A app reduz para 128 px (até 12 KB)."
            onApply={(img) => update(({ icon: _old, ...a }) => (img ? { ...a, icon: img } : a))}
            onClose={() => setImageOpen(false)}
          />
        )}
      </div>
      {!album.icon && (
        <div>
          <Field
            label="Texto do emblema"
            value={album.badge ?? ''}
            placeholder={albumBadge({ ...album, badge: '' })}
            maxLength={BADGE_MAX}
            aria-describedby="emblema-ajuda"
            onChange={(e) =>
              update(({ badge: _old, ...a }) =>
                e.target.value.trim() ? { ...a, badge: e.target.value } : a,
              )
            }
          />
          <p id="emblema-ajuda" className="mt-1 text-[12px] text-tx3">
            Vazio, usa a época do nome (ex.: 26/27). Até {BADGE_MAX} caracteres. Com imagem, o texto
            não aparece.
          </p>
        </div>
      )}
      <Field
        label="Nome"
        value={album.name}
        placeholder="Liga Portugal 2026/27"
        maxLength={80}
        onChange={(e) => update((a) => ({ ...a, name: e.target.value }))}
      />
      <Field
        label="Época"
        value={album.season}
        placeholder="2026/27"
        maxLength={20}
        onChange={(e) => update((a) => ({ ...a, season: e.target.value }))}
      />
      <Field
        label="Editora"
        value={album.publisher}
        placeholder="Opcional"
        maxLength={40}
        onChange={(e) => update((a) => ({ ...a, publisher: e.target.value }))}
      />
      <div className="grid grid-cols-3 gap-2">
        <Stat value={album.stickers.length} label="Cromos" />
        <Stat value={specials} label="Especiais" />
        <Stat value={album.sections.length} label="Secções" />
      </div>
      <p className="text-[12px] text-tx3">
        Começa pelas secções (clubes), depois junta os cromos à mão ou com um CSV. Grava quando
        quiseres: fica em rascunho até publicares.
      </p>
    </div>
  )
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-line bg-s1 py-3">
      <span className="font-d text-[26px] leading-none font-bold">{value}</span>
      <small className="mt-1 text-[11px] font-bold tracking-wider text-tx3 uppercase">
        {label}
      </small>
    </div>
  )
}
