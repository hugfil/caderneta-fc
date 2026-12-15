// Imagens sem Cloud Storage (plano Spark): a imagem é reduzida no telemóvel e gravada como
// data URL (texto) no Firestore. Limites pensados para caber folgado nos documentos.

export interface ImageSpec {
  /** Lado do quadrado final, em píxeis. */
  size: number
  /** Peso máximo do ficheiro final, em bytes. */
  maxBytes: number
  /** contain: cabe inteira, com transparência à volta (logos). cover: recorta ao centro (fotos). */
  fit: 'contain' | 'cover'
}

/** Logo do clube numa secção e imagem da caderneta: 128 px, até 12 KB. */
export const LOGO_SPEC: ImageSpec = { size: 128, maxBytes: 12 * 1024, fit: 'contain' }
/** Foto de perfil: 160 px, até 16 KB. */
export const AVATAR_SPEC: ImageSpec = { size: 160, maxBytes: 16 * 1024, fit: 'cover' }

/** Tamanho máximo (em caracteres) de um data URL com até `bytes` bytes (base64 + prefixo). */
export const dataUrlMaxLength = (bytes: number) => Math.ceil(bytes / 3) * 4 + 32

export const isDataImage = (s: unknown): s is string =>
  typeof s === 'string' && /^data:image\/(webp|png|jpeg);base64,/.test(s)

/** Bytes reais de um data URL em base64. */
export function dataUrlBytes(url: string) {
  const b64 = url.slice(url.indexOf(',') + 1)
  const pad = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0
  return Math.floor((b64.length * 3) / 4) - pad
}

export class ImageTooLargeError extends Error {
  readonly bytes: number
  constructor(bytes: number) {
    super('Imagem demasiado pesada')
    this.bytes = bytes
  }
}

/** Carrega um ficheiro de imagem. Com `keepUrl`, usa esse object URL e não o liberta (ex.: recorte). */
export async function loadImage(file: Blob, keepUrl?: string): Promise<HTMLImageElement> {
  const url = keepUrl ?? URL.createObjectURL(file)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    await img.decode()
    return img
  } finally {
    if (!keepUrl) URL.revokeObjectURL(url)
  }
}

/** Quadrado da imagem original (em píxeis dela) que fica na foto, escolhido no recorte. */
export interface Crop {
  x: number
  y: number
  side: number
}

/** Recorte por omissão de `fit: 'cover'`: o maior quadrado ao centro. */
export function centerCrop(w: number, h: number): Crop {
  const side = Math.min(w, h)
  return { x: (w - side) / 2, y: (h - side) / 2, side }
}

/**
 * Mantém o recorte dentro da imagem: o lado vai de `minSide` (zoom máximo) ao lado menor da
 * imagem, e o quadrado não sai das margens.
 */
export function clampCrop(c: Crop, w: number, h: number, minSide = 1): Crop {
  const side = Math.min(Math.max(c.side, Math.min(minSide, w, h)), w, h)
  return {
    side,
    x: Math.min(Math.max(c.x, 0), w - side),
    y: Math.min(Math.max(c.y, 0), h - side),
  }
}

/**
 * Reduz uma imagem ao quadrado do `spec` e devolve-a em WebP (ou PNG/JPEG onde o browser não
 * grava WebP), baixando a qualidade até caber em `maxBytes`. Lança ImageTooLargeError se não couber.
 * Com `crop` (só em `fit: 'cover'`), usa esse quadrado da imagem em vez do centro.
 */
export async function resizeImage(
  source: Blob | HTMLImageElement,
  spec: ImageSpec,
  crop?: Crop,
): Promise<string> {
  if (source instanceof Blob && !source.type.startsWith('image/'))
    throw new TypeError('Não é uma imagem')
  const img = source instanceof Blob ? await loadImage(source) : source
  const w = img.naturalWidth
  const h = img.naturalHeight
  if (!w || !h) throw new TypeError('Imagem vazia')

  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = spec.size
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  if (spec.fit === 'cover') {
    const c = clampCrop(crop ?? centerCrop(w, h), w, h)
    ctx.drawImage(img, c.x, c.y, c.side, c.side, 0, 0, spec.size, spec.size)
  } else {
    const scale = Math.min(spec.size / w, spec.size / h)
    const dw = w * scale
    const dh = h * scale
    ctx.drawImage(img, (spec.size - dw) / 2, (spec.size - dh) / 2, dw, dh)
  }

  let best: string | null = null
  for (const q of [0.9, 0.8, 0.7, 0.6, 0.5, 0.4]) {
    const url = canvas.toDataURL('image/webp', q)
    // Sem WebP (Safari antigo) o browser devolve PNG: a qualidade não muda nada.
    if (!url.startsWith('data:image/webp')) break
    best = url
    if (dataUrlBytes(url) <= spec.maxBytes) return url
  }
  if (!best || dataUrlBytes(best) > spec.maxBytes) {
    // Sem WebP: logos ficam em PNG (transparência), fotos em JPEG.
    if (spec.fit === 'contain') {
      const png = canvas.toDataURL('image/png')
      if (dataUrlBytes(png) <= spec.maxBytes) return png
      best = png
    } else {
      for (const q of [0.85, 0.7, 0.55, 0.4]) {
        const jpg = canvas.toDataURL('image/jpeg', q)
        if (dataUrlBytes(jpg) <= spec.maxBytes) return jpg
        best = jpg
      }
    }
  }
  throw new ImageTooLargeError(dataUrlBytes(best!))
}

export const formatKB = (bytes: number) =>
  `${(bytes / 1024).toLocaleString('pt-PT', { maximumFractionDigits: 1 })} KB`
