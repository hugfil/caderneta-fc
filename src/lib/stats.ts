// Fase 3: estatísticas do Início, lista para partilhar e conquistas.
// Funções puras, sem Firebase, testadas em stats.test.ts.
import {
  albumGroups,
  cmpN,
  progress,
  type Album,
  type Counts,
  type Progress,
  type StickerType,
} from './album'

export interface SectionStat extends Progress {
  id: string
  name: string
  color: string
  color2?: string
  pattern?: 'v' | 'h'
  /** Logo do clube (data URL), quando a caderneta o tem. */
  logo?: string
}

/**
 * Progresso de cada clube, pela ordem da caderneta, só com os cromos que ficam na secção do
 * clube (as séries com secção própria contam à parte, em specialStats). Clubes vazios ficam de fora.
 */
export function sectionStats(album: Album, counts: Counts): SectionStat[] {
  const out: SectionStat[] = []
  for (const g of albumGroups(album)) {
    if (g.kind !== 'club' || g.stickers.length === 0) continue
    out.push({
      id: g.section.id,
      name: g.section.name,
      color: g.section.color,
      color2: g.section.color2,
      pattern: g.section.pattern,
      logo: album.logos?.[g.section.id],
      ...progress(g.stickers, counts),
    })
  }
  return out
}

export interface SpecialStat extends Progress {
  id: string
  name: string
  /** Tipo de cromo (sem tipo: a linha dos raros). */
  type?: StickerType
}

/**
 * Progresso das séries e dos especiais: cada tipo com secção própria ou que conta como especial
 * (ex.: Emblema, Megacraques, Mercado de Inverno) e, se houver, dos raros (raro e muito raro).
 */
export function specialStats(album: Album, counts: Counts): SpecialStat[] {
  const out: SpecialStat[] = []
  for (const t of album.types) {
    if (!t.special && t.place !== 'own') continue
    const list = album.stickers.filter((s) => s.type === t.id)
    if (list.length) out.push({ id: t.id, name: t.name, type: t, ...progress(list, counts) })
  }
  const rare = album.stickers.filter((s) => s.rarity > 0)
  if (rare.length) out.push({ id: '_rare', name: 'Raros', ...progress(rare, counts) })
  return out
}

/** Os cromos com mais repetidos (exemplares a mais), do maior para o menor. */
export function topDups(album: Album, counts: Counts, k = 10) {
  return album.stickers
    .map((s) => ({ sticker: s, extra: (counts[s.n] ?? 0) - 1 }))
    .filter((x) => x.extra > 0)
    .sort((a, b) => b.extra - a.extra || cmpN(a.sticker.n, b.sticker.n))
    .slice(0, k)
}

// ---------------------------------------------------------------------------
// Lista para partilhar (WhatsApp, Telegram, copiar)
// ---------------------------------------------------------------------------

export type ExportMode = 'both' | 'dups' | 'missing'

/**
 * Texto da lista de repetidos e faltas, agrupado por secção para caber numa mensagem:
 *   SLB: 104(x2) 114 120
 * "(x2)" = 2 exemplares a mais. As séries com secção própria levam ⭐ e o nome.
 */
export function exportText(album: Album, counts: Counts, mode: ExportMode): string {
  const p = progress(album.stickers, counts)
  const groups = albumGroups(album)
  const lines = [`⚽ *Caderneta FC · ${album.name}* (${p.pct}%)`]

  const block = (title: string, pick: (n: string) => string | null) => {
    const rows: string[] = []
    for (const g of groups) {
      const items = g.stickers.map((s) => pick(s.n)).filter((x): x is string => x !== null)
      if (!items.length) continue
      rows.push(`${g.kind === 'type' ? `⭐ ${g.name}` : g.key}: ${items.join(' ')}`)
    }
    lines.push('', title, ...(rows.length ? rows : ['(nenhum)']))
  }

  if (mode !== 'missing')
    block(`🔁 *TENHO REPETIDOS (${p.dups})*`, (n) => {
      const extra = (counts[n] ?? 0) - 1
      return extra <= 0 ? null : extra === 1 ? n : `${n}(x${extra})`
    })
  if (mode !== 'dups')
    block(`📋 *FALTAM-ME (${p.missing})*`, (n) => ((counts[n] ?? 0) > 0 ? null : n))

  return lines.join('\n')
}

// ---------------------------------------------------------------------------
// Conquistas (substituem o "nível PRO"): calculadas a partir da coleção, sem escritas.
// ---------------------------------------------------------------------------

export type AchievementKind = 'milestone' | 'section' | 'category' | 'album'

export interface Achievement {
  id: string
  kind: AchievementKind
  title: string
  detail: string
  have: number
  total: number
  done: boolean
}

const MILESTONES: [string, number, string][] = [
  ['first', 1, 'Primeiro cromo'],
  ['p25', 25, 'Um quarto da caderneta'],
  ['p50', 50, 'Meio caminho'],
  ['p75', 75, 'Reta final'],
]

/** "1 cromo" / "12 cromos". */
export function cromos(n: number) {
  return n === 1 ? '1 cromo' : `${n} cromos`
}

/** "O único cromo de X" / "Todos os 12 cromos de X" (concordância em número). */
export function allOf(n: number, of: string) {
  return n === 1 ? `O único cromo de ${of}` : `Todos os ${n} cromos de ${of}`
}

/** "O único raro" / "Os 12 raros". */
export function countRare(n: number) {
  return n === 1 ? 'O único raro' : `Os ${n} raros`
}

export function achievements(album: Album, counts: Counts): Achievement[] {
  const p = progress(album.stickers, counts)
  const out: Achievement[] = []
  if (p.total === 0) return out

  for (const [id, pct, title] of MILESTONES) {
    const need = pct === 1 ? 1 : Math.ceil((p.total * pct) / 100)
    out.push({
      id,
      kind: 'milestone',
      title,
      detail: pct === 1 ? 'Colaste o primeiro cromo' : `${pct}% da caderneta (${need} cromos)`,
      have: Math.min(p.have, need),
      total: need,
      done: p.have >= need,
    })
  }

  for (const s of sectionStats(album, counts))
    out.push({
      id: `sec:${s.id}`,
      kind: 'section',
      title: `${s.name} completo`,
      detail: allOf(s.total, s.name),
      have: s.have,
      total: s.total,
      done: s.missing === 0,
    })

  for (const c of specialStats(album, counts))
    out.push({
      id: `cat:${c.id}`,
      kind: 'category',
      title: `${c.name}: coleção completa`,
      detail: c.id === '_rare' ? countRare(c.total) : allOf(c.total, c.name),
      have: c.have,
      total: c.total,
      done: c.missing === 0,
    })

  out.push({
    id: 'album',
    kind: 'album',
    title: 'Caderneta completa',
    detail: allOf(p.total, album.name),
    have: p.have,
    total: p.total,
    done: p.missing === 0,
  })
  return out
}

/** Ordem para mostrar: feitas primeiro (caderneta, categorias, clubes, marcos), depois as mais perto. */
export function sortAchievements(list: Achievement[]) {
  const rank: Record<AchievementKind, number> = { album: 0, category: 1, section: 2, milestone: 3 }
  return [...list].sort((a, b) => {
    if (a.done !== b.done) return a.done ? -1 : 1
    if (a.done) return rank[a.kind] - rank[b.kind]
    return b.have / b.total - a.have / a.total
  })
}

/** A conquista por fazer que está mais perto (para o "Próxima" do Início). */
export function nextAchievement(list: Achievement[]) {
  return sortAchievements(list).find((a) => !a.done) ?? null
}

/**
 * Conquistas novas desde a última vez (para a celebração).
 * `seen` null = primeira vez neste telemóvel: nada se celebra, só se regista o estado atual.
 */
export function newlyDone(list: Achievement[], seen: string[] | null): Achievement[] {
  if (seen === null) return []
  const s = new Set(seen)
  return list.filter((a) => a.done && !s.has(a.id))
}

export function shareAchievementText(a: Achievement, albumName: string) {
  return `🏆 ${a.title}! ${a.have} de ${a.total} na ${albumName} · Caderneta FC`
}
