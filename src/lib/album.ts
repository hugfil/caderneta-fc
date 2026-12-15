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

/** Categoria de cromos especiais do formato antigo (antes dos tipos). Só se lê para migrar. */
export interface Category {
  id: string
  name: string
}

/** Onde aparece um tipo de cromo: na secção do clube, ou numa secção própria depois dos clubes. */
export type TypePlace = 'club' | 'own'

/** Ícones que se podem dar a um tipo (o desenho está em components/TypeIcon.tsx). */
export const TYPE_ICONS = [
  'shield',
  'user',
  'refresh',
  'crown',
  'star',
  'zap',
  'wand',
  'sprout',
  'snowflake',
  'flame',
  'trophy',
  'gem',
] as const
export type TypeIconName = (typeof TYPE_ICONS)[number]

/** Tipo de cromo, personalizável por caderneta (ex.: Emblema, Jogador, Megacraques). */
export interface StickerType {
  id: string
  name: string
  place: TypePlace
  /** Conta como especial: filtro ★, equilíbrio das trocas, saquetas e "Séries e especiais". */
  special: boolean
  /** Cor de destaque; sem cor usa a da app (verde nos normais, dourado nos especiais). */
  color?: string
  icon?: TypeIconName
}

export interface Sticker {
  n: string // string para suportar "PT1" ou "00"
  name: string
  pos: string
  /** Section.id (clube). Nos tipos com secção própria é opcional ('' = sem clube). */
  section: string
  type: string // StickerType.id
  rarity: number // 0 normal, 1 raro, 2 muito raro
}

export interface AlbumData {
  name: string
  season: string
  publisher: string
  status: AlbumStatus
  sections: Section[]
  /** Tipos de cromo, pela ordem do editor (é também a ordem das secções próprias). */
  types: StickerType[]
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

/** Tipo dos cromos novos (e dos cromos normais das cadernetas antigas). */
export const DEFAULT_TYPE = 'jogador'

/** Tipos com que uma caderneta nova começa. */
export function defaultTypes(): StickerType[] {
  return [
    { id: 'emblema', name: 'Emblema', place: 'club', special: true, icon: 'shield' },
    { id: DEFAULT_TYPE, name: 'Jogador', place: 'club', special: false, icon: 'user' },
    {
      id: 'atualizacao',
      name: 'Atualização',
      place: 'club',
      special: false,
      color: '#fb923c',
      icon: 'refresh',
    },
    {
      id: 'megacraques',
      name: 'Megacraques',
      place: 'own',
      special: true,
      color: '#fbbf24',
      icon: 'crown',
    },
    {
      id: 'simbolos',
      name: 'Símbolos',
      place: 'own',
      special: true,
      color: '#f87171',
      icon: 'star',
    },
    {
      id: 'supersonicos',
      name: 'Supersónicos',
      place: 'own',
      special: true,
      color: '#a78bfa',
      icon: 'zap',
    },
    { id: 'magicos', name: 'Mágicos', place: 'own', special: true, color: '#f472b6', icon: 'wand' },
    {
      id: 'rookies',
      name: 'Rookies',
      place: 'own',
      special: true,
      color: '#a3e635',
      icon: 'sprout',
    },
    {
      id: 'mercado-inverno',
      name: 'Mercado de Inverno',
      place: 'own',
      special: false,
      color: '#7dd3fc',
      icon: 'snowflake',
    },
  ]
}

export function emptyAlbum(): AlbumData {
  return {
    name: '',
    season: '',
    publisher: '',
    status: 'draft',
    sections: [],
    types: defaultTypes(),
    stickers: [],
    totalStickers: 0,
    version: 0,
  }
}

type StoredAlbum = Partial<AlbumData> & { categories?: Category[] }

/** Lê um documento do Firestore com valores por omissão (documentos antigos ou incompletos). */
export function toAlbum(id: string, d: StoredAlbum): Album {
  const base = emptyAlbum()
  const { categories, ...rest } = d
  const album: Album = {
    ...base,
    ...rest,
    id,
    sections: (d.sections ?? []).map((s) => ({ ...s, range: s.range ?? null })),
    types: d.types ?? [],
    stickers: (d.stickers ?? []).map((s) => ({
      n: String(s.n),
      name: s.name ?? '',
      pos: s.pos ?? '',
      section: s.section ?? '',
      type: s.type ?? '',
      rarity: s.rarity ?? 0,
    })),
  }
  return d.types ? album : migrateTypes(album, categories ?? [])
}

/**
 * Converte uma caderneta do formato antigo (categorias de especiais) para tipos. Fica só em
 * memória; grava-se no formato novo da próxima vez que se guarda no editor.
 * - Começa pelos tipos por omissão; os cromos normais passam a Jogador.
 * - Cada categoria passa a um tipo especial (dourado). Se todos os cromos dela estavam numa
 *   secção só de especiais (ex.: "Estrelas"), o tipo fica com secção própria, os cromos ficam
 *   sem clube e a secção, se ficar vazia, desaparece.
 */
export function migrateTypes(album: Album, categories: Category[]): Album {
  const types = defaultTypes()
  const bySection = new Map<string, Sticker[]>()
  for (const st of album.stickers)
    bySection.set(st.section, [...(bySection.get(st.section) ?? []), st])
  const specialSections = new Set(
    [...bySection].filter(([, list]) => list.every((st) => st.type !== '')).map(([id]) => id),
  )
  const own = new Set<string>()
  for (const c of categories) {
    const list = album.stickers.filter((st) => st.type === c.id)
    const place: TypePlace =
      list.length > 0 && list.every((st) => specialSections.has(st.section)) ? 'own' : 'club'
    if (place === 'own') own.add(c.id)
    const existing = types.find((t) => t.id === c.id)
    if (existing) Object.assign(existing, { name: c.name, place, special: true })
    else types.push({ id: c.id, name: c.name, place, special: true, icon: 'star' })
  }
  const stickers = album.stickers.map((st) => {
    if (!st.type) return { ...st, type: DEFAULT_TYPE }
    if (own.has(st.type) && specialSections.has(st.section)) return { ...st, section: '' }
    return st
  })
  const used = new Set(stickers.map((st) => st.section))
  const sections = album.sections.filter((s) => !specialSections.has(s.id) || used.has(s.id))
  return { ...album, types, stickers, sections }
}

/** Tipos por id, para consultas rápidas. */
export function typeMap(a: Pick<AlbumData, 'types'>) {
  return new Map(a.types.map((t) => [t.id, t]))
}

/** O cromo conta como especial? (tipo especial; a raridade conta à parte onde interessa). */
export function isSpecial(types: Map<string, StickerType>, s: Sticker) {
  return types.get(s.type)?.special ?? false
}

/** Ids dos tipos especiais. */
export function specialTypeIds(a: Pick<AlbumData, 'types'>) {
  return new Set(a.types.filter((t) => t.special).map((t) => t.id))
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

/** Intervalo de números de um bloco (ex.: "#14–26"). Os números só com dígitos mandam: as
 * atualizações com letras (ex.: "U4") não esticam o intervalo. */
export function rangeLabel(stickers: Sticker[]) {
  if (stickers.length === 0) return ''
  const digits = stickers.filter((s) => /^\d+$/.test(s.n))
  const list = digits.length ? digits : stickers
  const first = list[0].n
  const last = list[list.length - 1].n
  return first === last ? `#${first}` : `#${first}–${last}`
}

/** Bloco da caderneta: um clube (secção) ou um tipo com secção própria (ex.: Megacraques). */
export type AlbumGroup =
  | { key: string; kind: 'club'; name: string; section: Section; stickers: Sticker[] }
  | { key: string; kind: 'type'; name: string; type: StickerType; stickers: Sticker[] }

/** Chave (e id na página) do bloco de um tipo com secção própria. */
export const typeGroupKey = (typeId: string) => `tipo-${typeId}`

/**
 * Cromos agrupados como aparecem na caderneta: primeiro os clubes, pela ordem das secções (todos,
 * mesmo vazios), com os cromos dos tipos que ficam no clube; depois os tipos com secção própria,
 * pela ordem dos tipos (só os que têm cromos). Dentro de cada bloco, pela ordem dos números.
 */
export function albumGroups(
  album: Pick<AlbumData, 'sections' | 'types' | 'stickers'>,
): AlbumGroup[] {
  const types = typeMap(album)
  const club = new Map<string, Sticker[]>(album.sections.map((s) => [s.id, []]))
  const own = new Map<string, Sticker[]>()
  for (const st of album.stickers) {
    if (types.get(st.type)?.place === 'own') own.set(st.type, [...(own.get(st.type) ?? []), st])
    else club.get(st.section)?.push(st)
  }
  const sort = (list: Sticker[]) => list.sort((a, b) => cmpN(a.n, b.n))
  const out: AlbumGroup[] = album.sections.map((section) => ({
    key: section.id,
    kind: 'club',
    name: section.name,
    section,
    stickers: sort(club.get(section.id) ?? []),
  }))
  for (const type of album.types) {
    const list = own.get(type.id)
    if (list?.length)
      out.push({
        key: typeGroupKey(type.id),
        kind: 'type',
        name: type.name,
        type,
        stickers: sort(list),
      })
  }
  return out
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
  const types = typeMap(a)
  if (a.types.length === 0) err('Não há tipos de cromo')
  const typeNames = new Set<string>()
  for (const t of a.types) {
    const k = norm(t.name)
    if (typeNames.has(k)) err(`Tipo repetido: ${t.name}`)
    typeNames.add(k)
  }

  const seen = new Map<string, string>()
  const usedSections = new Set<string>()
  let noName = 0
  for (const st of a.stickers) {
    if (!st.n.trim()) {
      err('Há cromos sem número')
      continue
    }
    const prev = seen.get(st.n)
    const type = types.get(st.type)
    const where = st.section || type?.name || '—'
    if (prev !== undefined) err(`Número ${st.n} repetido (${prev} e ${where})`)
    seen.set(st.n, where)
    if (!type) err(`Cromo ${st.n}: o tipo "${st.type || '—'}" não existe`)
    // Nos tipos com secção própria o clube é opcional; nos outros é obrigatório.
    if (st.section ? !sectionIds.has(st.section) : type?.place !== 'own')
      err(`Cromo ${st.n}: a secção "${st.section || '—'}" não existe`)
    usedSections.add(st.section)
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
      out.push({ n, name: '', pos: '', section: sec.id, type: defaultTypeId(a), rarity: 0 })
    }
  }
  return out
}

/** Tipo que os cromos novos levam: Jogador, ou o primeiro tipo normal do clube, ou o primeiro. */
export function defaultTypeId(a: Pick<AlbumData, 'types'>) {
  const t =
    a.types.find((x) => x.id === DEFAULT_TYPE) ??
    a.types.find((x) => x.place === 'club' && !x.special) ??
    a.types[0]
  return t?.id ?? ''
}

/**
 * Posição do bloco de cada cromo na caderneta (para ordenar): primeiro os clubes, pela ordem das
 * secções; depois os tipos com secção própria, pela ordem dos tipos.
 */
export function blockRank(a: Pick<AlbumData, 'sections' | 'types'>) {
  const order = new Map(a.sections.map((s, i) => [s.id, i]))
  const types = typeMap(a)
  const ownOrder = new Map(a.types.map((t, i) => [t.id, a.sections.length + i]))
  return (st: Sticker) =>
    types.get(st.type)?.place === 'own'
      ? (ownOrder.get(st.type) ?? 9999)
      : (order.get(st.section) ?? 9999)
}

/** Prepara o documento para gravar: ordena os cromos como na caderneta e atualiza o total. */
export function finalizeAlbum(a: AlbumData): AlbumData {
  const rank = blockRank(a)
  const stickers = [...a.stickers].sort((x, y) => rank(x) - rank(y) || cmpN(x.n, y.n))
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
  return { data: storedAlbum(icon ? { ...rest, icon } : rest), logos: kept }
}

/**
 * Documento a gravar. Leva `categories` vazio porque as regras do Firestore anteriores aos tipos
 * exigem o campo (assim a pré-visualização grava antes de as regras novas estarem publicadas).
 */
export function storedAlbum(a: AlbumData): AlbumData {
  return { ...a, categories: [] } as AlbumData
}

/** Quantos cromos da caderneta contam como especiais. */
export function countSpecials(a: Pick<AlbumData, 'types' | 'stickers'>) {
  const ids = specialTypeIds(a)
  return a.stickers.filter((s) => ids.has(s.type)).length
}

/** Logo do clube para pôr no cromo de emblema (só nos cromos do tipo Emblema com logo). */
export function emblemLogo(album: Pick<Album, 'logos'>, sticker: Sticker): string | undefined {
  return sticker.type === 'emblema' ? album.logos?.[sticker.section] : undefined
}
