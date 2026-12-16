import { describe, expect, it } from 'vitest'
import { toAlbum, type Sticker } from './album'
import {
  achievements,
  bestOf,
  packLuck,
  visibleAchievements,
  allOf,
  countRare,
  cromos,
  exportText,
  newlyDone,
  nextAchievement,
  sectionStats,
  specialStats,
  topDups,
} from './stats'

const st = (n: string, section: string, type = '', rarity = 0): Sticker => ({
  n,
  name: `Jogador ${n}`,
  pos: '',
  section,
  type,
  rarity,
})

const album = toAlbum('liga', {
  name: 'Liga 26/27',
  sections: [
    { id: 'SLB', name: 'Benfica', color: '#e30613', range: null },
    { id: 'FCP', name: 'Porto', color: '#1d4ed8', range: null },
    { id: 'EST', name: 'Estrelas', color: '#fbbf24', range: null },
    { id: 'VAZ', name: 'Vazia', color: '#000000', range: null },
  ],
  categories: [
    { id: 'estrela', name: 'Estrelas' },
    { id: 'emblema', name: 'Emblemas' },
  ],
  stickers: [
    st('1', 'SLB', 'emblema'),
    st('2', 'SLB'),
    st('3', 'SLB'),
    st('4', 'FCP', 'emblema'),
    st('5', 'FCP'),
    st('6', 'FCP'),
    st('E1', 'EST', 'estrela', 1),
    st('E2', 'EST', 'estrela', 2),
  ],
})

const counts = { '1': 1, '2': 3, '3': 2, '5': 1, E2: 2 }

describe('estatísticas', () => {
  it('progresso por clube ignora secções vazias e as séries com secção própria', () => {
    const s = sectionStats(album, counts)
    // A secção EST (só especiais) passou a série "Estrelas" com secção própria.
    expect(s.map((x) => x.id)).toEqual(['SLB', 'FCP'])
    expect(s[0]).toMatchObject({ have: 3, total: 3, missing: 0, dups: 3, pct: 100 })
    expect(s[1]).toMatchObject({ have: 1, total: 3, missing: 2 })
  })

  it('séries e especiais por tipo, e raros', () => {
    const s = specialStats(album, counts)
    expect(s.map((x) => [x.id, x.have, x.total])).toEqual([
      ['emblema', 1, 2],
      ['estrela', 1, 2],
      ['_rare', 1, 2],
    ])
  })

  it('top repetidos por exemplares a mais', () => {
    expect(topDups(album, counts).map((x) => [x.sticker.n, x.extra])).toEqual([
      ['2', 2],
      ['3', 1],
      ['E2', 1],
    ])
  })
})

describe('lista para partilhar', () => {
  it('agrupa por secção, marca (xN) e especiais', () => {
    const t = exportText(album, counts, 'both')
    expect(t).toBe(
      [
        '⚽ *Liga 26/27* · 62% completa',
        '',
        '🔁 *Repetidos para trocar (4)*',
        'SLB: 2 ×2 · 3',
        '⭐ Estrelas: E2',
        '',
        '📋 *Faltam-me (3)*',
        'FCP: 4 · 6',
        '⭐ Estrelas: E1',
        '',
        '×2 = tenho 2 para dar.',
        'Trocamos?',
        'Caderneta FC · caderneta-fc.web.app',
      ].join('\n'),
    )
  })

  it('só repetidos / só faltas / nada', () => {
    expect(exportText(album, counts, 'dups')).not.toContain('Faltam')
    expect(exportText(album, counts, 'missing')).not.toContain('Repetidos')
    expect(exportText(album, counts, 'missing')).not.toContain('para dar')
    expect(exportText(album, {}, 'dups')).toContain('Nenhum por agora.')
  })
})

describe('conquistas', () => {
  it('marcos, clubes, categorias e caderneta', () => {
    const a = achievements(album, counts)
    const done = a.filter((x) => x.done).map((x) => x.id)
    expect(done).toEqual(['first', 'p10', 'p25', 'p50', 'sec:SLB', 'clubs1'])
    expect(a.find((x) => x.id === 'album')).toMatchObject({ have: 5, total: 8, done: false })
    // A mais perto: 75% (5 de 6).
    expect(nextAchievement(a)?.id).toBe('p75')
  })

  it('celebra só as novas e nunca na primeira vez', () => {
    const a = achievements(album, counts)
    expect(newlyDone(a, null)).toEqual([])
    expect(newlyDone(a, ['first', 'p10', 'p25']).map((x) => x.id)).toEqual([
      'p50',
      'sec:SLB',
      'clubs1',
    ])
  })

  it('caderneta vazia não tem conquistas', () => {
    expect(achievements(toAlbum('x', { name: 'X' }), {})).toEqual([])
  })
})

describe('conquistas novas', () => {
  it('clubes: 1 e todos (5 só com 5 ou mais clubes)', () => {
    const ids = achievements(album, counts)
      .filter((a) => a.group === 'clubs')
      .map((a) => a.id)
    expect(ids).toEqual(['sec:SLB', 'sec:FCP', 'clubs1', 'clubsAll'])
  })

  it('saquetas pelo contador guardado', () => {
    const a = achievements(album, counts, { stats: { packs: 12 } })
    const packs = a.filter((x) => x.group === 'packs')
    expect(packs.map((x) => [x.id, x.done])).toEqual([
      ['packs1', true],
      ['packs10', true],
      ['packs50', false],
      ['packs100', false],
    ])
    expect(packs[2]).toMatchObject({ have: 12, total: 50, mark: '50' })
  })

  it('sorte só aparece depois de ganha', () => {
    const before = visibleAchievements(achievements(album, counts))
    expect(before.some((x) => x.group === 'luck')).toBe(false)
    const after = visibleAchievements(achievements(album, counts, { stats: { perfect: 'p1' } }))
    expect(after.filter((x) => x.group === 'luck').map((x) => x.id)).toEqual(['luck:perfect'])
  })

  it('trocas concluídas e repetidos dados', () => {
    const a = achievements(album, counts, { trades: { done: 1, given: 12 } })
    const t = Object.fromEntries(a.filter((x) => x.group === 'trades').map((x) => [x.id, x.done]))
    expect(t).toEqual({ trade1: true, trade5: false, given10: true })
    expect(achievements(album, counts).some((x) => x.group === 'trades')).toBe(false)
  })

  it('celebra primeiro a caderneta, depois os especiais', () => {
    const a = achievements(album, counts)
    const pick = (ids: string[]) => bestOf(a.filter((x) => ids.includes(x.id))).id
    expect(pick(['p50', 'album', 'sec:SLB'])).toBe('album')
    expect(pick(['p50', 'cat:estrela', 'sec:SLB'])).toBe('cat:estrela')
  })

  it('sorte de uma saqueta', () => {
    expect(packLuck(['3', '5', '6', 'E1'], album, { '3': 0, '5': 0 })).toEqual({
      perfect: true,
      rareFirst: true,
    })
    expect(packLuck(['1', '2', '3', '5'], album, counts)).toEqual({ allDups: true })
    // Dois iguais na mesma saqueta: o segundo já é repetido.
    expect(packLuck(['4', '4', '6', 'E1'], album, {})).toEqual({ rareFirst: true })
    // Com menos de 4 cromos não há saqueta perfeita.
    expect(packLuck(['4', '6'], album, {})).toEqual({})
  })
})

describe('concordância', () => {
  it('singular e plural', () => {
    expect(cromos(1)).toBe('1 cromo')
    expect(cromos(0)).toBe('0 cromos')
    expect(cromos(12)).toBe('12 cromos')
    expect(allOf(1, 'Emblemas')).toBe('O único cromo de Emblemas')
    expect(allOf(18, 'SL Benfica')).toBe('Todos os 18 cromos de SL Benfica')
    expect(countRare(1)).toBe('O único raro')
    expect(countRare(12)).toBe('Os 12 raros')
  })
})
