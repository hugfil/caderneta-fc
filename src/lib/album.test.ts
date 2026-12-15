import { describe, expect, it } from 'vitest'
import {
  albumBadge,
  albumGroups,
  finalizeAlbum,
  toAlbum,
  type Sticker,
  splitLogos,
  emptyAlbum,
  nextStickerDefaults,
  progress,
  stickersFromRanges,
  validateAlbum,
  type AlbumData,
} from './album'
import { applyCsv, parseCsv } from './csv'

const base = (): AlbumData => ({
  ...emptyAlbum(),
  name: 'Liga',
  sections: [{ id: 'SLB', name: 'SL Benfica', color: '#e30613', range: [1, 3] }],
})

describe('CSV', () => {
  it('importa linhas válidas e mostra só as com problemas', () => {
    const csv = [
      'numero;nome;posicao;secao;tipo;raridade',
      '1;António Silva;dc;SLB;;0',
      ';Sem número;;SLB;;',
      '1;Repetido;;SLB;;',
      '2;"Silva; Jr.";AV;SCP;especial;2',
      '3;X;;SLB;;9',
    ].join('\n')
    const r = parseCsv(csv, base())
    expect(r.valid.map((s) => s.n)).toEqual(['1', '2', '3'])
    expect(r.valid[0].pos).toBe('DC')
    expect(r.valid[1]).toMatchObject({
      name: 'Silva; Jr.',
      section: 'SCP',
      type: 'especial',
      rarity: 2,
    })
    expect(r.newSections.map((s) => s.id)).toEqual(['SCP'])
    expect(r.problems.filter((p) => p.level === 'error').map((p) => p.line)).toEqual([3, 4])
    expect(r.problems.some((p) => p.line === 6 && p.level === 'warning')).toBe(true)

    const album = applyCsv(base(), r)
    expect(album.sections.map((s) => s.id)).toEqual(['SLB', 'SCP'])
    expect(validateAlbum(album).filter((i) => i.level === 'error')).toEqual([])
  })

  it('aceita vírgulas e substitui números que já existem', () => {
    const a = {
      ...base(),
      stickers: [{ n: '1', name: 'Velho', pos: '', section: 'SLB', type: 'jogador', rarity: 0 }],
    }
    const r = parseCsv('1,Novo,,SLB', a)
    expect(r.separator).toBe(',')
    expect(r.replaced).toBe(1)
    expect(applyCsv(a, r).stickers).toHaveLength(1)
    expect(applyCsv(a, r).stickers[0].name).toBe('Novo')
  })
})

describe('caderneta', () => {
  it('cria os números dos intervalos e valida', () => {
    const a = base()
    expect(validateAlbum(a).some((i) => i.message === 'Não há cromos')).toBe(true)
    a.stickers = stickersFromRanges(a)
    expect(a.stickers.map((s) => s.n)).toEqual(['1', '2', '3'])
    const issues = validateAlbum(a)
    expect(issues.filter((i) => i.level === 'error')).toEqual([])
    expect(issues.some((i) => i.message === '3 cromos sem nome')).toBe(true)
  })

  it('deteta números repetidos e secções inexistentes', () => {
    const a = base()
    a.stickers = [
      { n: '1', name: 'A', pos: '', section: 'SLB', type: 'jogador', rarity: 0 },
      { n: '1', name: 'B', pos: '', section: 'XYZ', type: 'jogador', rarity: 0 },
    ]
    const msgs = validateAlbum(a).map((i) => i.message)
    expect(msgs).toContain('Número 1 repetido (SLB e XYZ)')
    expect(msgs).toContain('Cromo 1: a secção "XYZ" não existe')
  })

  it('calcula o progresso', () => {
    const a = base()
    a.stickers = stickersFromRanges(a)
    expect(progress(a.stickers, { '1': 3, '2': 1 })).toEqual({
      total: 3,
      have: 2,
      missing: 1,
      dups: 2,
      pct: 66,
    })
  })
})

describe('nextStickerDefaults (+ Cromo)', () => {
  const sec = (id: string, range: [number, number] | null) => ({
    id,
    name: id,
    color: '#000',
    range,
  })
  const st = (n: string, section: string) => ({
    n,
    name: '',
    pos: '',
    section,
    type: '',
    rarity: 0,
  })

  it('passa à secção seguinte quando a última com cromos está completa', () => {
    const a = {
      sections: [sec('SCB', [1, 2]), sec('FCP', [3, 4]), sec('SCP', [5, 6])],
      stickers: [st('1', 'SCB'), st('2', 'SCB')],
    }
    expect(nextStickerDefaults(a)).toEqual({ section: 'FCP', n: '3' })
  })

  it('continua na mesma secção enquanto falta o intervalo', () => {
    const a = {
      sections: [sec('SCB', [1, 3]), sec('FCP', [4, 5])],
      stickers: [st('1', 'SCB'), st('3', 'SCB')],
    }
    expect(nextStickerDefaults(a)).toEqual({ section: 'SCB', n: '2' })
  })

  it('sem intervalos: secção seguinte e maior número + 1', () => {
    const a = {
      sections: [sec('SCB', null), sec('FCP', null), sec('SCP', null)],
      stickers: [st('1', 'SCB'), st('2', 'SCB')],
    }
    expect(nextStickerDefaults(a)).toEqual({ section: 'FCP', n: '3' })
  })

  it('sem cromos começa na primeira secção; com filtro usa a do filtro', () => {
    const a = { sections: [sec('SCB', [10, 12]), sec('FCP', null)], stickers: [] }
    expect(nextStickerDefaults(a)).toEqual({ section: 'SCB', n: '10' })
    expect(nextStickerDefaults(a, 'FCP')).toEqual({ section: 'FCP', n: '1' })
  })
})

describe('splitLogos', () => {
  it('tira os logos do documento e esquece os de secções apagadas', () => {
    const a = {
      ...emptyAlbum(),
      name: 'Liga',
      sections: [{ id: 'SCB', name: 'SC Braga', color: '#e30613', range: null }],
      logos: { SCB: 'data:image/webp;base64,AAAA', OLD: 'data:image/webp;base64,BBBB' },
    }
    const { data, logos } = splitLogos(a)
    expect('logos' in data).toBe(false)
    expect('icon' in data).toBe(false)
    expect(logos).toEqual({ SCB: 'data:image/webp;base64,AAAA' })
    expect(splitLogos({ ...a, icon: 'data:image/webp;base64,CC' }).data.icon).toBe(
      'data:image/webp;base64,CC',
    )
  })
})

describe('albumBadge (texto da caderneta)', () => {
  const b = (name: string, season = '', badge?: string) => albumBadge({ name, season, badge })
  it('lê a época em vários formatos', () => {
    expect(b('Liga Portugal 2026/2027')).toBe('26/27')
    expect(b('Liga Portugal', '2026/27')).toBe('26/27')
    expect(b('Liga 2026-27')).toBe('26/27')
    expect(b('Liga 26/27')).toBe('26/27')
    expect(b('Liga 2026 – 2027')).toBe('26/27')
  })
  it('ano solto, iniciais e texto à mão', () => {
    expect(b('Mundial 2026')).toBe('26')
    expect(b('Taça da Liga')).toBe('TDL')
    expect(b('Liga Portugal 2026/2027', '', 'LP')).toBe('LP')
    expect(b('Liga Portugal 2026/2027', '', '  ')).toBe('26/27')
  })
})

describe('tipos de cromo', () => {
  const st = (n: string, section: string, type: string): Sticker => ({
    n,
    name: `J${n}`,
    pos: '',
    section,
    type,
    rarity: 0,
  })

  it('uma caderneta nova já traz os tipos por omissão', () => {
    expect(emptyAlbum().types.map((t) => [t.id, t.place, t.special])).toEqual([
      ['emblema', 'club', true],
      ['jogador', 'club', false],
      ['atualizacao', 'club', false],
      ['megacraques', 'own', true],
      ['simbolos', 'own', true],
      ['supersonicos', 'own', true],
      ['magicos', 'own', true],
      ['rookies', 'own', true],
      ['mercado-inverno', 'own', false],
    ])
  })

  it('migra o formato antigo: normais a Jogador, categorias a tipos especiais', () => {
    const a = toAlbum('x', {
      name: 'Antiga',
      sections: [
        { id: 'SLB', name: 'Benfica', color: '#e30613', range: null },
        { id: 'EST', name: 'Estrelas', color: '#fbbf24', range: null },
      ],
      categories: [
        { id: 'especial', name: 'Especiais' },
        { id: 'estrela', name: 'Estrelas' },
        { id: 'emblema', name: 'Emblemas' },
      ],
      stickers: [
        st('1', 'SLB', 'emblema'),
        st('2', 'SLB', ''),
        st('3', 'SLB', 'especial'),
        st('E1', 'EST', 'estrela'),
        st('E2', 'EST', 'estrela'),
      ],
    } as Parameters<typeof toAlbum>[1])
    const byId = new Map(a.types.map((t) => [t.id, t]))
    expect(byId.get('emblema')).toMatchObject({ name: 'Emblemas', place: 'club', special: true })
    expect(byId.get('especial')).toMatchObject({ place: 'club', special: true })
    expect(byId.get('estrela')).toMatchObject({ name: 'Estrelas', place: 'own', special: true })
    expect(a.stickers.map((s) => [s.n, s.section, s.type])).toEqual([
      ['1', 'SLB', 'emblema'],
      ['2', 'SLB', 'jogador'],
      ['3', 'SLB', 'especial'],
      ['E1', '', 'estrela'],
      ['E2', '', 'estrela'],
    ])
    // A secção só de especiais ficou vazia e desaparece.
    expect(a.sections.map((s) => s.id)).toEqual(['SLB'])
    expect(validateAlbum(a).filter((i) => i.level === 'error')).toEqual([])
    expect('categories' in a).toBe(false)
  })

  it('não volta a migrar uma caderneta que já tem tipos', () => {
    const types = [{ id: 'jogador', name: 'Jogador', place: 'club' as const, special: false }]
    const a = toAlbum('x', { name: 'Nova', types, stickers: [st('1', 'SLB', 'jogador')] })
    expect(a.types).toEqual(types)
  })

  it('agrupa: clubes primeiro, depois as secções próprias pela ordem dos tipos', () => {
    const a: AlbumData = {
      ...base(),
      sections: [
        { id: 'SLB', name: 'Benfica', color: '#e30613', range: null },
        { id: 'SCP', name: 'Sporting', color: '#0a8a3a', range: null },
      ],
      stickers: [
        st('300', '', 'mercado-inverno'),
        st('201', 'SCP', 'megacraques'),
        st('200', 'SLB', 'megacraques'),
        st('U1', 'SCP', 'atualizacao'),
        st('2', 'SCP', 'jogador'),
        st('1', 'SLB', 'emblema'),
        st('250', 'SLB', 'simbolos'),
      ],
    }
    expect(albumGroups(a).map((g) => [g.key, g.stickers.map((s) => s.n)])).toEqual([
      ['SLB', ['1']],
      ['SCP', ['2', 'U1']],
      ['tipo-megacraques', ['200', '201']],
      ['tipo-simbolos', ['250']],
      ['tipo-mercado-inverno', ['300']],
    ])
    expect(finalizeAlbum(a).stickers.map((s) => s.n)).toEqual([
      '1',
      '2',
      'U1',
      '200',
      '201',
      '250',
      '300',
    ])
    expect(validateAlbum(a).filter((i) => i.level === 'error')).toEqual([])
  })

  it('valida: clube obrigatório só fora das secções próprias, e o tipo tem de existir', () => {
    const a: AlbumData = {
      ...base(),
      stickers: [st('1', '', 'jogador'), st('2', '', 'megacraques'), st('3', 'SLB', 'xpto')],
    }
    const msgs = validateAlbum(a).map((i) => i.message)
    expect(msgs).toContain('Cromo 1: a secção "—" não existe')
    expect(msgs.some((m) => m.startsWith('Cromo 2'))).toBe(false)
    expect(msgs).toContain('Cromo 3: o tipo "xpto" não existe')
  })

  it('CSV: tipo pelo nome ou id, vazio = Jogador, sem secção nas secções próprias', () => {
    const csv = [
      '1;Emblema;;SLB;Emblema;0',
      '2;Jogador;GR;SLB;;0',
      '200;Craque;AV;;megacraques;0',
      '201;Sem clube;AV;;jogador;0',
      '300;Nova série;AV;;Lendas;0',
    ].join('\n')
    const r = parseCsv(csv, base())
    expect(r.valid.map((s) => [s.n, s.section, s.type])).toEqual([
      ['1', 'SLB', 'emblema'],
      ['2', 'SLB', 'jogador'],
      ['200', '', 'megacraques'],
      ['300', '', 'lendas'],
    ])
    expect(r.problems.find((p) => p.line === 4)?.message).toBe('Falta a secção')
    expect(r.newTypes).toMatchObject([{ id: 'lendas', name: 'Lendas', place: 'own' }])
  })
})
