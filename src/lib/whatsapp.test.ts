import { describe, expect, it } from 'vitest'
import {
  formatPhone,
  groupPhone,
  normalizePhone,
  phoneDigits,
  phoneError,
  tradeMessage,
  waLink,
} from './whatsapp'

describe('normalizePhone', () => {
  it('aceita telemóveis portugueses, com ou sem indicativo', () => {
    for (const s of [
      '912345678',
      '912 345 678',
      '+351 912 345 678',
      '00351912345678',
      '+351-912-345-678',
    ])
      expect(normalizePhone(s)).toBe('351912345678')
  })
  it('recusa o que não tem 9 dígitos a começar por 9', () => {
    for (const s of ['', 'abc', '9', '91234567', '212345678', '812345678', '+351 212 345 678'])
      expect(normalizePhone(s)).toBeNull()
  })
})

describe('phoneDigits e phoneError (enquanto se escreve)', () => {
  it('fica só com os 9 dígitos do número', () => {
    expect(phoneDigits('912 34')).toBe('91234')
    expect(phoneDigits('+351 912 345 678')).toBe('912345678')
    expect(phoneDigits('9123456789')).toBe('912345678')
  })
  it('avisa logo se não começa por 9', () => {
    expect(phoneError('')).toBe('')
    expect(phoneError('91')).toBe('')
    expect(phoneError('2')).toBe('O número tem de começar por 9.')
  })
  it('agrupa de 3 em 3', () => {
    expect(groupPhone('9123')).toBe('912 3')
    expect(groupPhone('912345678')).toBe('912 345 678')
  })
})

describe('formatPhone e waLink', () => {
  it('formata e monta o link', () => {
    expect(formatPhone('351912345678')).toBe('+351 912 345 678')
    expect(formatPhone('447700900123')).toBe('+447700900123')
    expect(waLink('351912345678', 'Olá #1')).toBe('https://wa.me/351912345678?text=Ol%C3%A1%20%231')
  })
  it('escreve a primeira mensagem com os cromos de cada lado', () => {
    const m = tradeMessage({
      myName: 'Rui',
      otherName: 'Ana',
      albumName: 'Liga 26/27',
      give: ['1', '2'],
      receive: ['30'],
    })
    expect(m).toBe(
      [
        'Olá, Ana! Rui aqui, da troca que combinámos na Caderneta FC (Liga 26/27).',
        'Eu dou: #1 #2',
        'Tu dás: #30',
        'Quando e onde nos encontramos?',
      ].join('\n'),
    )
  })
  it('diz que é oferta quando um dos lados não dá nada', () => {
    const m = tradeMessage({
      myName: 'Rui',
      otherName: 'Ana',
      albumName: 'X',
      give: ['1'],
      receive: [],
    })
    expect(m).toContain('Tu dás: nada, é oferta 🎁')
  })
})
