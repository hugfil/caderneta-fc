import { describe, expect, it } from 'vitest'
import type { Sticker } from './album'
import {
  buildIndex,
  classifyPack,
  countsAfterUndo,
  lookup,
  packWhen,
  parseSpoken,
  joinDigits,
  pickSpoken,
  rangeText,
  summarize,
  summaryText,
} from './pack'

const st = (n: string, extra: Partial<Sticker> = {}): Sticker => ({
  n,
  name: `Jogador ${n}`,
  pos: '',
  section: 'SLB',
  type: 'jogador',
  rarity: 0,
  ...extra,
})

const stickers = [
  ...Array.from({ length: 538 }, (_, i) => st(String(i + 1))),
  ...Array.from({ length: 54 }, (_, i) => st(`E${i + 1}`, { type: 'especial' })),
]
const index = buildIndex({ stickers })

describe('procurar cromos', () => {
  it('encontra números exatos, ignora zeros à esquerda e maiúsculas', () => {
    expect(lookup('45', index)).toMatchObject({ state: 'exact', sticker: { n: '45' } })
    expect(lookup('045', index)).toMatchObject({ state: 'exact', sticker: { n: '45' } })
    expect(lookup('e12', index)).toMatchObject({ state: 'exact', sticker: { n: 'E12' } })
    expect(lookup('', index)).toEqual({ state: 'empty' })
  })

  it('distingue números ainda incompletos de inválidos', () => {
    expect(lookup('E', index)).toEqual({ state: 'partial' })
    expect(lookup('999', index)).toEqual({ state: 'invalid' })
    expect(lookup('E99', index)).toEqual({ state: 'invalid' })
  })

  it('descreve a gama válida', () => {
    expect(rangeText(stickers)).toBe('1 a 538, mais E1–E54')
    expect(index.prefixes).toEqual(['E'])
  })
})

describe('classificar a saqueta', () => {
  it('novo, repetido e repetido dentro da mesma saqueta', () => {
    const by = (n: string) => index.byKey.get(n)!
    const items = classifyPack(
      [by('204'), by('112'), by('45'), by('45'), by('E2')],
      { '112': 3 },
      new Set(['especial']),
    )
    expect(items.map((i) => [i.sticker.n, i.kind, i.after])).toEqual([
      ['204', 'new', 1],
      ['112', 'dup', 4],
      ['45', 'new', 1],
      ['45', 'dup', 2],
      ['E2', 'new', 1],
    ])
    const s = summarize(items)
    expect(s).toEqual({ new: 2, dup: 2, special: 1 })
    expect(summaryText(s)).toBe('2 novos · 2 repetidos · 1 especial')
  })

  it('desfazer nunca deixa contagens negativas', () => {
    expect(countsAfterUndo(['1', '1', '2', '3'], { '1': 3, '2': 0 })).toEqual({
      '1': 1,
      '2': 0,
      '3': 0,
    })
  })
})

describe('ditado por voz', () => {
  it('algarismos', () => {
    expect(parseSpoken('112 204 45')).toEqual(['112', '204', '45'])
    expect(parseSpoken('112, 204 e 45')).toEqual(['112', '204', '45'])
  })

  it('por extenso', () => {
    expect(parseSpoken('cento e doze duzentos e quatro quarenta e cinco')).toEqual([
      '112',
      '204',
      '45',
    ])
    expect(parseSpoken('cento e vinte e cinco, três, dez cinco')).toEqual(['125', '3', '10', '5'])
    expect(parseSpoken('quinhentos e trinta e oito')).toEqual(['538'])
  })

  it('prefixos de especiais', () => {
    expect(parseSpoken('é 12, E3 e12', ['E'])).toEqual(['E12', 'E3', 'E12'])
    expect(parseSpoken('112 e 45', ['E'])).toEqual(['112', '45'])
    expect(parseSpoken('112 e é 45', ['E'])).toEqual(['112', 'E45'])
    expect(parseSpoken('é doze', ['E'])).toEqual(['E12'])
  })
})

describe('data das saquetas', () => {
  it('hoje, ontem e outros dias', () => {
    const now = new Date(2026, 11, 13, 21, 0)
    expect(packWhen(new Date(2026, 11, 13, 18, 42), now)).toBe('Hoje, 18:42')
    expect(packWhen(new Date(2026, 11, 12, 10, 5), now)).toBe('Ontem, 10:05')
    expect(packWhen(new Date(2026, 11, 1, 9, 0), now)).toMatch(/^1 dez, 09:00$/)
  })
})

describe('escolher a leitura do ditado', () => {
  it('fica com a primeira leitura em que todos os números existem', () => {
    expect(pickSpoken(['1 1 2000', '112'], index)).toEqual({ text: '112', numbers: ['112'] })
    expect(pickSpoken(['112 e 45', '112 E45'], index).numbers).toEqual(['112', '45'])
  })
  it('junta algarismos separados quando só assim o número existe', () => {
    expect(joinDigits('1 2 3')).toBe('123')
    expect(joinDigits('1\u2009 1\u202f2')).toBe('112')
    // Numa caderneta de 100 a 200, "1 2 3" só pode ser o 123.
    const big = buildIndex({
      stickers: Array.from({ length: 101 }, (_, i) => st(String(100 + i))),
    })
    expect(pickSpoken(['1 2 3'], big)).toEqual({ text: '123', numbers: ['123'] })
    // Se os algarismos separados existem, fica a leitura original.
    expect(pickSpoken(['1 2 3'], index).numbers).toEqual(['1', '2', '3'])
  })

  it('sem nenhuma leitura certa, fica a mais provável', () => {
    expect(pickSpoken(['999', '998'], index)).toEqual({ text: '999', numbers: ['999'] })
    expect(pickSpoken([], index)).toEqual({ text: '', numbers: [] })
  })
})
