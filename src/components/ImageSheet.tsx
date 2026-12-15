import { Crop as CropIcon, ImagePlus, Trash2 } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import {
  centerCrop,
  dataUrlBytes,
  loadImage,
  type Crop,
  formatKB,
  ImageTooLargeError,
  resizeImage,
  type ImageSpec,
} from '../lib/image'
import { reportError } from '../lib/status'
import { Button } from './Button'
import { ImageCropper } from './ImageCropper'
import { Sheet } from './Sheet'

/**
 * Painel para escolher uma imagem (logo, imagem da caderneta, foto de perfil). A imagem é
 * reduzida no telemóvel ao tamanho final e mostrada já como vai ficar, com o peso em KB.
 * Nas fotos (`fit: 'cover'`) abre primeiro o recorte, para escolher a parte que fica.
 * Montar só quando está aberto: o rascunho começa sempre no valor atual.
 */
export function ImageSheet({
  title,
  spec,
  value,
  preview,
  hint,
  extra,
  onApply,
  onClose,
}: {
  title: string
  spec: ImageSpec
  /** Data URL atual (ou null sem imagem). */
  value: string | null
  /** Desenha a pré-visualização com a imagem do rascunho (null = sem imagem). */
  preview: (img: string | null) => ReactNode
  /** Indicação do ficheiro ideal (ex.: PNG 512×512 com fundo transparente). */
  hint: ReactNode
  /** Ações extra (ex.: usar a foto da conta Google), recebem o setter do rascunho. */
  extra?: (set: (img: string | null) => void, img: string | null) => ReactNode
  onApply: (img: string | null) => void
  onClose: () => void
}) {
  const [img, setImg] = useState(value)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const hintId = useId()
  // Foto original escolhida (para recortar e voltar a ajustar) e o recorte atual.
  const [source, setSource] = useState<{ img: HTMLImageElement; url: string } | null>(null)
  const [crop, setCrop] = useState<Crop | null>(null)
  const [cropping, setCropping] = useState(false)
  const [lastCrop, setLastCrop] = useState<Crop | null>(null)

  useEffect(
    () => () => {
      if (source) URL.revokeObjectURL(source.url)
    },
    [source],
  )

  function fail(err: unknown) {
    if (err instanceof ImageTooLargeError)
      setError(
        `Mesmo reduzida, a imagem fica com ${formatKB(err.bytes)} (máximo ${formatKB(spec.maxBytes)}). Experimenta uma imagem mais simples ou com fundo transparente.`,
      )
    else {
      reportError('Imagem', err)
      setError('Não foi possível ler esta imagem. Experimenta um PNG, JPEG ou WebP.')
    }
  }

  async function pick(file: File | undefined) {
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      if (spec.fit === 'cover') {
        if (!file.type.startsWith('image/')) throw new TypeError('Não é uma imagem')
        const url = URL.createObjectURL(file)
        const el = await loadImage(file, url)
        if (!el.naturalWidth || !el.naturalHeight) throw new TypeError('Imagem vazia')
        setSource({ img: el, url })
        setCrop(centerCrop(el.naturalWidth, el.naturalHeight))
        setLastCrop(null)
        setCropping(true)
      } else setImg(await resizeImage(file, spec))
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }

  async function applyCrop() {
    if (!source || !crop) return
    setBusy(true)
    setError(null)
    try {
      setImg(await resizeImage(source.img, spec, crop))
      setLastCrop(crop)
      setCropping(false)
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  function cancelCrop() {
    setCropping(false)
    setError(null)
    if (lastCrop) setCrop(lastCrop)
    else setSource(null) // a foto nova não chegou a ser usada
  }

  const isData = !!img?.startsWith('data:')

  if (cropping && source && crop)
    return (
      <Sheet open onClose={onClose} title="Recortar a foto">
        <ImageCropper
          src={source.url}
          width={source.img.naturalWidth}
          height={source.img.naturalHeight}
          crop={crop}
          onChange={setCrop}
        />
        {error && (
          <p role="alert" className="mt-2 text-[13px] text-red">
            {error}
          </p>
        )}
        <div className="mt-4 flex gap-2">
          <Button onClick={cancelCrop}>Voltar</Button>
          <Button variant="pri" disabled={busy} onClick={applyCrop}>
            {busy ? 'A preparar…' : 'Recortar'}
          </Button>
        </div>
      </Sheet>
    )

  return (
    <Sheet open onClose={onClose} title={title}>
      <div className="flex items-center gap-4 rounded-lg border border-line bg-s1 p-3">
        {preview(img)}
        <div className="min-w-0 flex-1 text-[13px]">
          <p className="font-semibold">
            {busy ? 'A preparar…' : img ? 'Imagem escolhida' : 'Sem imagem'}
          </p>
          <p className="text-tx2">
            {img && isData
              ? `${spec.size}×${spec.size} px · ${formatKB(dataUrlBytes(img))}`
              : img
                ? 'Da conta Google'
                : 'Mostra o texto no lugar da imagem'}
          </p>
        </div>
      </div>

      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => pick(e.target.files?.[0])}
      />
      <div className="mt-3 flex flex-col gap-2">
        <Button aria-describedby={hintId} disabled={busy} onClick={() => input.current?.click()}>
          <ImagePlus size={18} aria-hidden /> {img ? 'Escolher outra imagem' : 'Escolher imagem'}
        </Button>
        {source && lastCrop && img?.startsWith('data:') && (
          <Button variant="ghost" onClick={() => setCropping(true)}>
            <CropIcon size={18} aria-hidden /> Ajustar o recorte
          </Button>
        )}
        {extra?.(setImg, img)}
        {img && (
          <Button variant="ghost" className="text-red" onClick={() => setImg(null)}>
            <Trash2 size={18} aria-hidden /> Remover imagem
          </Button>
        )}
      </div>
      <p id={hintId} className="mt-3 text-[12px] text-tx3">
        {hint}
      </p>
      {error && (
        <p role="alert" className="mt-2 text-[13px] text-red">
          {error}
        </p>
      )}

      <div className="mt-4 flex gap-2">
        <Button onClick={onClose}>Cancelar</Button>
        <Button
          variant="pri"
          disabled={busy || img === value}
          onClick={() => {
            onApply(img)
            onClose()
          }}
        >
          Usar
        </Button>
      </div>
    </Sheet>
  )
}
