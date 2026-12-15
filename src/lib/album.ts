// Modelo de uma caderneta (docs/PLANO_DESENVOLVIMENTO.md §4.1) e funções puras sobre ela.
// Uma caderneta inteira vive num só documento albums/{id}: 1 leitura carrega tudo.

export type AlbumStatus = 'draft' | 'published' | 'archived'

/** Secção da caderneta: normalmente um clube (sigla, nome, cor no lugar do emblema). */
export interface Section {
  id: string // sigla, ex.: "SLB"
  name: string
  color: string
  /** Segunda cor (clubes com duas cores), opcional. */
  color2?: string
  /** Como se dividem as duas cores: 'v' = esquerda/direita, 'h' = cima/baixo. */
  pattern?: SectionPattern
  range: [number, number] | null // intervalo de números, opcional
}

export type SectionPattern = 'v' | 'h'

/** Cores típicas de clubes, para o seletor de cor das secções. */
export const CLUB_COLORS: { hex: string; name: string }[] = [
  { hex: '#e30613', name: 'Vermelho' },
  { hex: '#a50021', name: 'Encarnado escuro' },
  { hex: '#7a1f2b', name: 'Grená' },
  { hex: '#f26b1d', name: 'Laranja' },
  { hex: '#ffd200', name: 'Amarelo' },
  { hex: '#c9a227', name: 'Dourado' },
  { hex: '#0a8a3a', name: 'Verde' },
  { hex: '#0b5d3b', name: 'Verde-escuro' },
  { hex: '#65a30d', name: 'Verde-lima' },
  { hex: '#5bb4e5', name: 'Azul-celeste' },
  { hex: '#1d4ed8', name: 'Azul' },
  { hex: '#0b2a5b', name: 'Azul-escuro' },
  { hex: '#0891b2', name: 'Ciano' },
  { hex: '#6d28d9', name: 'Roxo' },
  { hex: '#db2777', name: 'Rosa' },
  { hex: '#7c4a1e', name: 'Castanho' },
  { hex: '#6b7280', name: 'Cinzento' },
  { hex: '#111827', name: 'Antracite' },
  { hex: '#ffffff', name: 'Branco' },
  { hex: '#000000', name: 'Preto' },
]

/** Categoria de cromos especiais (ex.: "Estrelas", "Emblemas"). */
export interface Category {
  id: string
  name: string
}

export interface Sticker {
  n: string // string para suportar "PT1" ou "00"
  name: string
  pos: string
  section: string // Section.id
  type: string // '' = normal; senão Category.id (especial)
  rarity: number // 0 normal, 1 raro, 2 muito raro
}

export interface AlbumData {
  name: string
  season: string
  publisher: string
  status: AlbumStatus
  sections: Section[]
  categories: Category[]
  stickers: Sticker[]
  totalStickers: number
  version: number
  /** Texto do emblema escrito à mão (até 5 caracteres); vazio = automático (albumBadge). */
  badge?: string
  /** Imagem da caderneta (data URL, até 12 KB); sem ela mostra-se o texto de albumBadge. */
  icon?: string
  /**
   * Logos das secções por sigla (data URL). Só em memória: grava-se à parte, em
   * albums/{id}/assets/logos, para o documento da caderneta não crescer.
   */
  logos?: Record<string, string>
}

export interface Album extends AlbumData {
  id: string
}

export const STATUS_LABEL: Record<AlbumStatus, string> = {
  draft: 'Rascunho',
  published: 'Publicada',
  archived: 'Arquivada',
}

export const SECTION_COLORS = [
  '#e30613',
  '#0a8a3a',
  '#1d4ed8',
  '#f59e0b',
  '#111827',
  '#7c3aed',
  '#db2777',
  '#0891b2',
  '#65a30d',
  '#ea580c',
]

export function emptyAlbum(): AlbumData {
  return {
    name: '',
    season: '',
    publisher: '',
    status: 'draft',
    sections: [],
    categories: [{ id: 'especial', name: 'Especiais' }],
    stickers: [],
    totalStickers: 0,
    version: 0,
  }
}

/** Lê um documento do Firestore com valores por omissão (documentos antigos ou incompletos). */
export function toAlbum(id: string, d: Partial<AlbumData>): Album {
  const base = emptyAlbum()
  return {
    ...base,
    ...d,
    id,
    sections: (d.sections ?? []).map((s) => ({ ...s, range: s.range ?? null })),
    categories: d.categories ?? [],
    stickers: (d.stickers ?? []).map((s) => ({
      n: String(s.n),
      name: s.name ?? '',
      pos: s.pos ?? '',
      section: s.section ?? '',
      type: s.type ?? '',
      rarity: s.rarity ?? 0,
    })),
  }
}

export const cmpN = (a: string, b: string) =>
  a.localeCompare(b, 'pt', { numeric: true, sensitivity: 'base' })

/** Normaliza texto para pesquisa: sem acentos e em minúsculas. */
export function norm(s: string) {
  return s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
}

export function slugify(s: string) {
  return norm(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
}

export function newAlbumId(name: string) {
  const rand = Math.random().toString(36).slice(2, 6)
  return `${slugify(name) || 'caderneta'}-${rand}`
}

/**
 * Texto do "emblema" da caderneta quando não tem imagem. Por ordem:
 * texto escrito à mão no editor; época (ex.: "2026/2027", "2026-27" → "26/27");
 * ano solto (ex.: "Mundial 2026" → "26"); iniciais do nome (ex.: "Taça da Liga" → "TDL").
 */
export function albumBadge(a: Pick<AlbumData, 'name' | 'season' | 'badge'>) {
  const manual = a.badge?.trim()
  if (manual) return manual.slice(0, BADGE_MAX)
  for (const text of [a.season, a.name]) {
    const season = text?.match(/(?:\d{2})?(\d{2})\s*[/\-–]\s*(?:\d{2})?(\d{2})(?!\d)/)
    if (season) return `${season[1]}/${season[2]}`
  }
  const year = (a.season || a.name).match(/(\d{2})(?!.*\d)/)
  if (year) return year[1]
  return (
    a.name
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .slice(0, 3)
      .toUpperCase() || '?'
  )
}

/** Tamanho máximo do texto do emblema da caderneta (cabe "26/27"). */
export const BADGE_MAX = 5

export function rangeLabel(stickers: Sticker[]) {
  if (stickers.length === 0) return ''
  const first = stickers[0].n
  const last = stickers[stickers.length - 1].n
  return first === last ? `#${first}` : `#${first}–${last}`
}

/** Cromos agrupados por secção, pela ordem das secções e dos números. */
export function groupBySection(album: Album) {
  const bySection = new Map<string, Sticker[]>()
  for (const s of album.sections) bySection.set(s.id, [])
  for (const st of album.stickers) bySection.get(st.section)?.push(st)
  return album.sections.map((section) => ({
    section,
    stickers: (bySection.get(section.id) ?? []).sort((a, b) => cmpN(a.n, b.n)),
  }))
}

export type Counts = Record<string, number>

export interface Progress {
  total: number
  have: number
  missing: number
  dups: number
  pct: number
}

export function progress(stickers: Sticker[], counts: Counts): Progress {
  let have = 0
  let dups = 0
  for (const s of stickers) {
    const c = counts[s.n] ?? 0
    if (c > 0) {
      have++
      dups += c - 1
    }
  }
  const total = stickers.length
  return {
    total,
    have,
    missing: total - have,
    dups,
    pct: total ? Math.floor((have / total) * 100) : 0,
  }
}

// ---------------------------------------------------------------------------
// Validação antes de publicar
// ---------------------------------------------------------------------------

export interface Issue {
  level: 'error' | 'warning'
  message: string
}

export function validateAlbum(a: AlbumData): Issue[] {
  const issues: Issue[] = []
  const err = (message: string) => issues.push({ level: 'error', message })
  const warn = (message: string) => issues.push({ level: 'warning', message })

  if (!a.name.trim()) err('A caderneta não tem nome')
  if (a.sections.length === 0) err('Não há secções')
  if (a.stickers.length === 0) err('Não há cromos')

  const sectionIds = new Set<string>()
  for (const s of a.sections) {
    if (sectionIds.has(s.id)) err(`Sigla de secção repetida: ${s.id}`)
    sectionIds.add(s.id)
  }
  const catIds = new Set(a.categories.map((c) => c.id))

  const seen = new Map<string, string>()
  const usedSections = new Set<string>()
  let noName = 0
  for (const st of a.stickers) {
    if (!st.n.trim()) {
      err('Há cromos sem número')
      continue
    }
    const prev = seen.get(st.n)
    if (prev !== undefined) err(`Número ${st.n} repetido (${prev} e ${st.section})`)
    seen.set(st.n, st.section)
    if (!sectionIds.has(st.section))
      err(`Cromo ${st.n}: a secção "${st.section || '—'}" não existe`)
    usedSections.add(st.section)
    if (st.type && !catIds.has(st.type)) err(`Cromo ${st.n}: o tipo "${st.type}" não existe`)
    if (!st.name.trim()) noName++
  }

  const empty = a.sections.filter((s) => !usedSections.has(s.id))
  if (empty.length === 1) warn(`A secção ${empty[0].id} não tem cromos`)
  else if (empty.length > 1) warn(`${empty.length} secções sem cromos`)
  if (noName === 1) warn('1 cromo sem nome')
  else if (noName > 1) warn(`${noName} cromos sem nome`)

  return issues
}

/** Cromos em falta nos intervalos das secções (para gerar números de uma vez). */
export function stickersFromRanges(a: AlbumData): Sticker[] {
  const existing = new Set(a.stickers.map((s) => s.n))
  const out: Sticker[] = []
  for (const sec of a.sections) {
    if (!sec.range) continue
    const [from, to] = sec.range
    for (let i = from; i <= to; i++) {
      const n = String(i)
      if (existing.has(n)) continue
      existing.add(n)
      out.push({ n, name: '', pos: '', section: sec.id, type: '', rarity: 0 })
    }
  }
  return out
}

/** Prepara o documento para gravar: ordena os cromos e atualiza o total. */
export function finalizeAlbum(a: AlbumData): AlbumData {
  const order = new Map(a.sections.map((s, i) => [s.id, i]))
  const stickers = [...a.stickers].sort(
    (x, y) => (order.get(x.section) ?? 999) - (order.get(y.section) ?? 999) || cmpN(x.n, y.n),
  )
  return { ...a, stickers, totalStickers: stickers.length }
}

/**
 * Sugestão para "+ Cromo": secção e número do próximo cromo.
 * - Com um filtro de secção ativo, fica nessa secção.
 * - Sem filtro, continua na última secção (pela ordem) que já tem cromos enquanto o intervalo
 *   dela não estiver completo; se estiver completo (ou não tiver intervalo), passa à secção
 *   seguinte. Sem cromos nenhuns, começa na primeira secção.
 * - Número: o primeiro que falta no intervalo da secção; sem intervalo, o maior número + 1.
 */
export function nextStickerDefaults(
  a: Pick<AlbumData, 'sections' | 'stickers'>,
  filter = '',
): { section: string; n: string } {
  const has = new Set(a.stickers.map((s) => s.section))
  const nums = new Set(a.stickers.map((s) => s.n))
  const missingIn = (sec: Section) => {
    if (!sec.range) return null
    for (let i = sec.range[0]; i <= sec.range[1]; i++) if (!nums.has(String(i))) return String(i)
    return null
  }
  let target: Section | undefined = a.sections.find((s) => s.id === filter)
  if (!target) {
    const lastIdx = a.sections.findLastIndex((s) => has.has(s.id))
    if (lastIdx < 0) target = a.sections[0]
    else {
      const last = a.sections[lastIdx]
      target = missingIn(last) ? last : (a.sections[lastIdx + 1] ?? last)
    }
  }
  const all = a.stickers.map((s) => Number(s.n)).filter(Number.isInteger)
  const n = (target && missingIn(target)) ?? (all.length ? String(Math.max(...all) + 1) : '1')
  return { section: target?.id ?? '', n }
}

/**
 * Separa o que vai para o documento da caderneta dos logos (que têm documento próprio).
 * Só ficam logos de secções que existem; sem imagem, o campo icon não se grava.
 */
export function splitLogos(a: AlbumData): { data: AlbumData; logos: Record<string, string> } {
  const { logos = {}, icon, ...rest } = a
  const ids = new Set(a.sections.map((s) => s.id))
  const kept: Record<string, string> = {}
  for (const [id, url] of Object.entries(logos)) if (ids.has(id) && url) kept[id] = url
  return { data: icon ? { ...rest, icon } : rest, logos: kept }
}
