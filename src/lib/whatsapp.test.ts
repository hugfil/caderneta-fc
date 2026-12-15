import { describe, expect, it } from 'vitest'
import { formatPhone, normalizePhone, tradeMessage, waLink } from './whatsapp'

describe('normalizePhone', () => {
  it('aceita telemóveis portugueses em vários formatos', () => {
    for (const s of [
      '912345678',
      '912 345 678',
      '+351 912 345 678',
      '00351912345678',
      '+351-912-345-678',
    ])
      expect(normalizePhone(s)).toBe('351912345678')
  })
  it('aceita números de outros países com indicativo', () => {
    expect(normalizePhone('+44 7700 900123')).toBe('447700900123')
    expect(normalizePhone('0034 612 345 678')).toBe('34612345678')
  })
  it('recusa lixo, fixos portugueses e números curtos', () => {
    for (const s of [
      '',
      'abc',
      '12345',
      '+351 212 345 678',
      '212345678',
      '91234567',
      'tel: 912345678',
    ])
      expect(normalizePhone(s)).toBeNull()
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
      albumName: 'Liga 26/27',
      give: ['1', '2'],
      receive: ['30'],
    })
    expect(m).toContain('eu dou #1 #2')
    expect(m).toContain('tu dás #30')
  })
})
