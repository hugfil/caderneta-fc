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
 *   SLB: 104 ×2 · 114 · 120
 * "×2" = 2 exemplares a mais (para dar). As séries com secção própria levam ⭐ e o nome.
 * Acaba com um convite para trocar e o endereço da app.
 */
export function exportText(
  album: Album,
  counts: Counts,
  mode: ExportMode,
  appUrl = 'caderneta-fc.web.app',
): string {
  const p = progress(album.stickers, counts)
  const groups = albumGroups(album)
  const lines = [`⚽ *${album.name}* · ${p.pct}% completa`]
  let multi = 0 // maior número de repetidos de um só cromo, para a legenda

  const block = (title: string, pick: (n: string) => string | null) => {
    const rows: string[] = []
    for (const g of groups) {
      const items = g.stickers.map((s) => pick(s.n)).filter((x): x is string => x !== null)
      if (!items.length) continue
      rows.push(`${g.kind === 'type' ? `⭐ ${g.name}` : g.key}: ${items.join(' · ')}`)
    }
    lines.push('', title, ...(rows.length ? rows : ['Nenhum por agora.']))
  }

  if (mode !== 'missing')
    block(`🔁 *Repetidos para trocar (${p.dups})*`, (n) => {
      const extra = (counts[n] ?? 0) - 1
      if (extra > 1) multi = Math.max(multi, extra)
      return extra <= 0 ? null : extra === 1 ? n : `${n} ×${extra}`
    })
  if (mode !== 'dups')
    block(`📋 *Faltam-me (${p.missing})*`, (n) => ((counts[n] ?? 0) > 0 ? null : n))

  lines.push('')
  if (multi) lines.push(`×${multi} = tenho ${multi} para dar.`)
  lines.push('Trocamos?', `Caderneta FC · ${appUrl}`)
  return lines.join('\n')
}

// ---------------------------------------------------------------------------
// Conquistas (substituem o "nível PRO"): calculadas a partir da coleção. Só as saquetas e a sorte
// precisam de um campo guardado na coleção (stats), escrito na mesma escrita da saqueta.
// ---------------------------------------------------------------------------

export type AchievementGroup = 'progress' | 'clubs' | 'specials' | 'packs' | 'luck' | 'trades'

/** Ícone de cada conquista (desenhado em AchievementBadge). */
export type AchievementIcon =
  | 'sticker'
  | 'flag'
  | 'quarter'
  | 'half'
  | 'trending'
  | 'timer'
  | 'trophy'
  | 'club'
  | 'medal'
  | 'shields'
  | 'gem'
  | 'type'
  | 'pack'
  | 'clover'
  | 'repeat'
  | 'sparkles'
  | 'handshake'
  | 'swap'
  | 'gift'

export interface Achievement {
  id: string
  group: AchievementGroup
  icon: AchievementIcon
  title: string
  detail: string
  have: number
  total: number
  done: boolean
  /** Só aparece depois de ganha (as de sorte são surpresas). */
  hidden?: boolean
  /** Número pequeno no crachá (ex.: 10 saquetas). */
  mark?: string
  /** Clube da conquista (emblema e cores). */
  section?: SectionStat
  /** Tipo de cromo da conquista (ícone e cor do tipo). */
  type?: StickerType
}

/** Contadores guardados na coleção (users/{uid}/collections/{albumId}.stats). */
export interface CollectionStats {
  /** Saquetas registadas (soma ao guardar, desconta no Desfazer). */
  packs?: number
  /** Id da saqueta que ganhou cada conquista de sorte (o Desfazer dessa saqueta tira-a). */
  perfect?: string
  allDups?: string
  rareFirst?: string
}

/** O que não vem da coleção: contadores guardados e trocas concluídas nesta caderneta. */
export interface AchievementExtras {
  stats?: CollectionStats
  trades?: { done: number; given: number }
}

/** Uma saqueta "de sorte" precisa de pelo menos 4 cromos. */
export const LUCK_MIN = 4

const MILESTONES: [string, number, string, AchievementIcon][] = [
  ['first', 0, 'Primeiro cromo', 'sticker'],
  ['p10', 10, 'Arranque', 'flag'],
  ['p25', 25, 'Um quarto da caderneta', 'quarter'],
  ['p50', 50, 'Meio caminho', 'half'],
  ['p75', 75, 'Reta final', 'trending'],
  ['p90', 90, 'Quase lá', 'timer'],
]

const PACKS = [1, 10, 50, 100]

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

const step = (have: number, need: number) => ({
  have: Math.min(have, need),
  total: need,
  done: have >= need,
})

export function achievements(
  album: Album,
  counts: Counts,
  extras: AchievementExtras = {},
): Achievement[] {
  const p = progress(album.stickers, counts)
  const out: Achievement[] = []
  if (p.total === 0) return out

  // Progresso
  for (const [id, pct, title, icon] of MILESTONES) {
    const need = pct === 0 ? 1 : Math.ceil((p.total * pct) / 100)
    out.push({
      id,
      group: 'progress',
      icon,
      title,
      detail: pct === 0 ? 'Colaste o primeiro cromo' : `${pct}% da caderneta (${cromos(need)})`,
      ...step(p.have, need),
    })
  }
  out.push({
    id: 'album',
    group: 'progress',
    icon: 'trophy',
    title: 'Caderneta completa',
    detail: allOf(p.total, album.name),
    have: p.have,
    total: p.total,
    done: p.missing === 0,
  })

  // Clubes: um por clube, mais 1, 5 e todos completos.
  const clubs = sectionStats(album, counts)
  for (const s of clubs)
    out.push({
      id: `sec:${s.id}`,
      group: 'clubs',
      icon: 'club',
      title: `${s.name} completo`,
      detail: allOf(s.total, s.name),
      have: s.have,
      total: s.total,
      done: s.missing === 0,
      section: s,
    })
  if (clubs.length > 1) {
    const full = clubs.filter((s) => s.missing === 0).length
    const tiers: [string, number, string, AchievementIcon][] = [
      ['clubs1', 1, 'Primeiro clube completo', 'medal'],
      ['clubs5', 5, '5 clubes completos', 'medal'],
      ['clubsAll', clubs.length, 'Todos os clubes', 'shields'],
    ]
    for (const [id, need, title, icon] of tiers) {
      if (need > clubs.length || (need === clubs.length && id !== 'clubsAll')) continue
      out.push({
        id,
        group: 'clubs',
        icon,
        title,
        detail:
          id === 'clubsAll'
            ? `Os ${clubs.length} clubes completos`
            : `${need} de ${clubs.length} clubes completos`,
        mark: id === 'clubs5' ? '5' : undefined,
        ...step(full, need),
      })
    }
  }

  // Séries e especiais: um por tipo, mais os raros.
  for (const c of specialStats(album, counts))
    out.push({
      id: `cat:${c.id}`,
      group: 'specials',
      icon: c.type ? 'type' : 'gem',
      title: `${c.name}: coleção completa`,
      detail: c.id === '_rare' ? countRare(c.total) : allOf(c.total, c.name),
      have: c.have,
      total: c.total,
      done: c.missing === 0,
      type: c.type,
    })

  // Saquetas (contador guardado na coleção).
  const packs = extras.stats?.packs ?? 0
  for (const n of PACKS)
    out.push({
      id: `packs${n}`,
      group: 'packs',
      icon: 'pack',
      title: n === 1 ? 'Primeira saqueta' : `${n} saquetas`,
      detail: n === 1 ? 'Registaste a primeira saqueta' : `${n} saquetas registadas`,
      mark: n === 1 ? undefined : String(n),
      ...step(packs, n),
    })

  // Sorte: só aparecem depois de ganhas.
  const luck: [keyof CollectionStats, string, string, AchievementIcon][] = [
    ['perfect', 'Saqueta perfeita', 'Uma saqueta só com cromos novos', 'clover'],
    ['allDups', 'Já tenho!', 'Uma saqueta só com repetidos', 'repeat'],
    ['rareFirst', 'Raro à primeira', 'Um raro novo numa saqueta', 'sparkles'],
  ]
  for (const [key, title, detail, icon] of luck) {
    const done = !!extras.stats?.[key]
    out.push({
      id: `luck:${key}`,
      group: 'luck',
      icon,
      title,
      detail,
      hidden: true,
      ...step(+done, 1),
    })
  }

  // Trocas concluídas nesta caderneta.
  if (extras.trades) {
    const { done, given } = extras.trades
    out.push(
      {
        id: 'trade1',
        group: 'trades',
        icon: 'handshake',
        title: 'Primeira troca',
        detail: 'Concluíste a primeira troca',
        ...step(done, 1),
      },
      {
        id: 'trade5',
        group: 'trades',
        icon: 'swap',
        title: '5 trocas',
        detail: '5 trocas concluídas',
        mark: '5',
        ...step(done, 5),
      },
      {
        id: 'given10',
        group: 'trades',
        icon: 'gift',
        title: '10 repetidos dados',
        detail: 'Deste 10 repetidos em trocas',
        ...step(given, 10),
      },
    )
  }
  return out
}

/** Para mostrar: conquistas por grupo, sem as escondidas que ainda não se ganharam. */
export function visibleAchievements(list: Achievement[]) {
  return list.filter((a) => a.done || !a.hidden)
}

// Para celebrar e ordenar as feitas: a caderneta completa à frente de tudo, os marcos no fim.
const RANK: Record<AchievementGroup, number> = {
  progress: 6,
  specials: 1,
  clubs: 2,
  luck: 3,
  trades: 4,
  packs: 5,
}

/** Ordem: feitas primeiro (caderneta e especiais antes de clubes e saquetas), depois as mais perto. */
export function sortAchievements(list: Achievement[]) {
  return [...list].sort((a, b) => {
    if (a.done !== b.done) return a.done ? -1 : 1
    if (a.done)
      return (
        (a.id === 'album' ? -1 : 0) - (b.id === 'album' ? -1 : 0) || RANK[a.group] - RANK[b.group]
      )
    return b.have / b.total - a.have / a.total
  })
}

/** Qual é a melhor para celebrar quando se ganham várias de uma vez. */
export function bestOf(list: Achievement[]) {
  return sortAchievements(list.map((a) => ({ ...a, done: true })))[0]
}

/** Conquistas de sorte que uma saqueta ganha (para guardar em stats). */
export function packLuck(
  numbers: string[],
  album: Album,
  counts: Counts,
): Partial<Record<'perfect' | 'allDups' | 'rareFirst', true>> {
  const out: Partial<Record<'perfect' | 'allDups' | 'rareFirst', true>> = {}
  const byN = new Map(album.stickers.map((s) => [s.n, s]))
  const seen = new Map<string, number>()
  let fresh = 0
  let dups = 0
  for (const n of numbers) {
    const before = (counts[n] ?? 0) + (seen.get(n) ?? 0)
    seen.set(n, (seen.get(n) ?? 0) + 1)
    if (before === 0) {
      fresh++
      if ((byN.get(n)?.rarity ?? 0) > 0) out.rareFirst = true
    } else dups++
  }
  if (numbers.length >= LUCK_MIN && fresh === numbers.length) out.perfect = true
  if (numbers.length >= LUCK_MIN && dups === numbers.length) out.allDups = true
  return out
}

/** A conquista por fazer que está mais perto (para o "Próxima" do Início). */
export function nextAchievement(list: Achievement[]) {
  return sortAchievements(list).find((a) => !a.done && !a.hidden) ?? null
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
  return `🏆 ${a.title}! ${a.detail} · ${albumName} · Caderneta FC`
}
