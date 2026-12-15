import { describe, expect, it } from 'vitest'
import { toAlbum, type Sticker } from './album'
import {
  addRejected,
  balanceText,
  hiddenUids,
  wasRejected,
  countsAfterTrade,
  initials,
  listingLists,
  matchWith,
  mySide,
  needsMe,
  noLongerDup,
  openTradeWith,
  shortName,
  suggestions,
  tradeGroup,
  type Listing,
  type Trade,
} from './trades'

const st = (n: string, type = '', rarity = 0): Sticker => ({
  n,
  name: `Jogador ${n}`,
  pos: '',
  section: 'A',
  type,
  rarity,
})

const album = toAlbum('liga', {
  name: 'Liga',
  sections: [{ id: 'A', name: 'A', color: '#000000', range: null }],
  categories: [{ id: 'estrela', name: 'Estrelas' }],
  stickers: ['1', '2', '3', '4', '5', '6'].map((n) => st(n)).concat([st('E1', 'estrela', 1)]),
})

const listing = (uid: string, haves: string[], owned: string[], name = uid): Listing => ({
  uid,
  albumId: 'liga',
  displayName: name,
  photoURL: null,
  haves,
  owned,
  updatedAt: null,
})

describe('listingLists', () => {
  it('repetidos (≥2) e colados (≥1), ordenados', () => {
    expect(listingLists({ '10': 1, '2': 3, E1: 2, '3': 0 })).toEqual({
      haves: ['2', 'E1'],
      owned: ['2', '10', 'E1'],
    })
  })
})

describe('matchWith', () => {
  // Eu: tenho 1 (x3), 2 (x2), 3; faltam 4, 5, 6, E1.
  const mine = { '1': 3, '2': 2, '3': 1 }

  it('cruza repetidos com faltas dos dois lados e sugere k ↔ k', () => {
    const m = matchWith(album, mine, listing('b', ['4', '5', 'E1'], ['4', '5', 'E1', '2']))
    expect(m.canGet.map((s) => s.n)).toEqual(['E1', '4', '5']) // especiais primeiro
    expect(m.canGive.map((s) => s.n)).toEqual(['1']) // o 2 o outro já tem
    expect(m.suggestion).toEqual({ get: ['E1'], give: ['1'] })
  })

  it('sem nada que o outro queira não há troca perfeita', () => {
    const m = matchWith(album, mine, listing('b', ['4'], ['1', '2', '4']))
    expect(m.canGet).toHaveLength(1)
    expect(m.suggestion).toEqual({ get: [], give: [] })
  })
})

describe('suggestions', () => {
  const mine = { '1': 3, '2': 2, '3': 1 }
  it('trocas perfeitas primeiro (mais cromos), depois o resto; sem mim nem inúteis', () => {
    const { perfect, others } = suggestions(
      album,
      mine,
      [
        listing('eu', ['4'], []),
        listing('pouco', ['4'], ['4']), // quer 1 e 2, dá 4: 1 ↔ 1
        listing('muito', ['4', '5'], ['4', '5']), // 2 ↔ 2
        listing('so-da', ['6'], ['6', '1', '2']),
        listing('nada', ['1'], ['1', '2', '3', '4', '5', '6', 'E1']),
      ],
      'eu',
    )
    expect(perfect.map((m) => m.listing.uid)).toEqual(['muito', 'pouco'])
    expect(others.map((m) => m.listing.uid)).toEqual(['so-da'])
  })
})

describe('balanceText', () => {
  it('conta especiais de cada lado', () => {
    expect(balanceText(album, ['E1'], ['1'])).toBe('Recebes mais especiais (1 contra 0)')
    expect(balanceText(album, ['4'], ['1'])).toBe('Equilibrada: o mesmo número de cada lado')
    expect(balanceText(album, ['4', '5'], ['1'])).toBe('Recebes mais 1 do que dás')
  })
})

const trade = (extra: Partial<Trade> = {}): Trade => ({
  id: 't',
  albumId: 'liga',
  albumName: 'Liga',
  fromUid: 'a',
  toUid: 'b',
  fromName: 'Ana',
  toName: 'Bruno',
  give: ['1'],
  get: ['4', '5'],
  status: 'pending',
  received: {},
  contacts: {},
  createdAt: null,
  updatedAt: null,
  ...extra,
})

describe('propostas', () => {
  it('mySide vira o ponto de vista para quem recebe a proposta', () => {
    expect(mySide(trade(), 'a')).toMatchObject({ mine: true, receive: ['4', '5'], give: ['1'] })
    expect(mySide(trade(), 'b')).toMatchObject({
      mine: false,
      otherName: 'Ana',
      receive: ['1'],
      give: ['4', '5'],
    })
  })

  it('grupos e o que precisa de mim', () => {
    expect(tradeGroup(trade(), 'b')).toBe('respond')
    expect(tradeGroup(trade(), 'a')).toBe('sent')
    const acc = trade({ status: 'accepted', received: { a: true } })
    expect(tradeGroup(acc, 'a')).toBe('meet')
    expect(needsMe(acc, 'a')).toBe(false)
    expect(needsMe(acc, 'b')).toBe(true)
    expect(needsMe(trade(), 'a')).toBe(false)
    expect(tradeGroup(trade({ status: 'completed' }), 'a')).toBe('done')
  })

  it('countsAfterTrade: +1 no que recebo, −1 no que dou, nunca abaixo de 0', () => {
    expect(countsAfterTrade({ '1': 3, '2': 1 }, ['4', '4'], ['1', '2', '3'])).toEqual({
      '4': 2,
      '1': 2,
      '2': 0,
      '3': 0,
    })
  })

  it('avisa quando já não tenho o repetido', () => {
    expect(noLongerDup({ '1': 2, '2': 1 }, ['1', '2', '3'])).toEqual(['2', '3'])
  })

  it('encontra uma proposta em aberto com a mesma pessoa', () => {
    const list = [trade({ status: 'rejected' }), trade({ id: 'x', status: 'accepted' })]
    expect(openTradeWith(list, 'liga', 'b')?.id).toBe('x')
    expect(openTradeWith(list, 'outra', 'b')).toBeNull()
  })

  it('shortName', () => {
    expect(shortName('João Pedro Silva')).toBe('João S.')
    expect(shortName('Rita')).toBe('Rita')
  })
})

describe('initials', () => {
  it('usa o primeiro e o último nome', () => {
    expect(initials('Hugo Gonçalves')).toBe('HG')
    expect(initials('Hugo Teste')).toBe('HT')
    expect(initials('Ana Maria da Silva')).toBe('AS')
    expect(initials('  ana  ')).toBe('A')
  })
  it('com um email, usa a parte antes do @', () => {
    expect(initials('hugfil@gmail.com')).toBe('H')
    expect(initials('ana.silva@gmail.com')).toBe('AS')
  })
  it('sem nada, mostra ?', () => {
    expect(initials('')).toBe('?')
  })
})

describe('contra abusos', () => {
  it('esconde quem bloqueei e quem me bloqueou', () => {
    const b = (blocker: string, blocked: string) => ({
      blocker,
      blocked,
      blockedName: blocked,
      createdAt: null,
    })
    expect([...hiddenUids([b('eu', 'ana'), b('rui', 'eu')], 'eu')].sort()).toEqual(['ana', 'rui'])
  })

  it('uma proposta igual a uma recusada (por qualquer ordem) conta como repetida', () => {
    const r = [{ give: ['1', '2'], get: ['3'] }]
    expect(wasRejected(r, ['2', '1'], ['3'])).toBe(true)
    expect(wasRejected(r, ['1'], ['3'])).toBe(false)
    expect(wasRejected(r, ['1', '2'], ['3', '4'])).toBe(false)
    expect(wasRejected(r, ['3'], ['1', '2'])).toBe(false)
    expect(wasRejected([], ['1'], ['3'])).toBe(false)
  })

  it('guarda só as últimas 20 recusas', () => {
    const many = Array.from({ length: 20 }, (_, i) => ({ give: [`${i}`], get: [] }))
    const next = addRejected(many, { give: ['x'], get: [] })
    expect(next).toHaveLength(20)
    expect(next[0].give).toEqual(['1'])
    expect(next[19].give).toEqual(['x'])
  })
})
