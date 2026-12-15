import { describe, expect, it } from 'vitest'
import { toAlbum, type Sticker } from './album'
import {
  achievements,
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
        '⚽ *Caderneta FC · Liga 26/27* (62%)',
        '',
        '🔁 *TENHO REPETIDOS (4)*',
        'SLB: 2(x2) 3',
        '⭐ Estrelas: E2',
        '',
        '📋 *FALTAM-ME (3)*',
        'FCP: 4 6',
        '⭐ Estrelas: E1',
      ].join('\n'),
    )
  })

  it('só repetidos / só faltas / nada', () => {
    expect(exportText(album, counts, 'dups')).not.toContain('FALTAM')
    expect(exportText(album, counts, 'missing')).not.toContain('REPETIDOS')
    expect(exportText(album, {}, 'dups')).toContain('(nenhum)')
  })
})

describe('conquistas', () => {
  it('marcos, clubes, categorias e caderneta', () => {
    const a = achievements(album, counts)
    const done = a.filter((x) => x.done).map((x) => x.id)
    expect(done).toEqual(['first', 'p25', 'p50', 'sec:SLB'])
    expect(a.find((x) => x.id === 'album')).toMatchObject({ have: 5, total: 8, done: false })
    // A mais perto: 75% (5 de 6).
    expect(nextAchievement(a)?.id).toBe('p75')
  })

  it('celebra só as novas e nunca na primeira vez', () => {
    const a = achievements(album, counts)
    expect(newlyDone(a, null)).toEqual([])
    expect(newlyDone(a, ['first', 'p25']).map((x) => x.id)).toEqual(['p50', 'sec:SLB'])
  })

  it('caderneta vazia não tem conquistas', () => {
    expect(achievements(toAlbum('x', { name: 'X' }), {})).toEqual([])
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
