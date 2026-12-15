import { describe, expect, it } from 'vitest'
import { passwordOk, passwordRules, passwordStrength } from './password'

describe('passwordRules', () => {
  it('pede 10 caracteres, uma letra e um número', () => {
    expect(passwordOk('abc123')).toBe(false)
    expect(passwordOk('abcdefghij')).toBe(false)
    expect(passwordOk('1234567890')).toBe(false)
    expect(passwordOk('cromos2026x')).toBe(true)
    expect(passwordOk('ação2026çãé')).toBe(true)
  })

  it('diz o que falta', () => {
    const r = passwordRules('abc')
    expect(r.filter((x) => !x.ok).map((x) => x.id)).toEqual(['length', 'number'])
  })
})

describe('passwordStrength', () => {
  it('fraca quando não cumpre as regras', () => {
    expect(passwordStrength('')).toBe(0)
    expect(passwordStrength('abc123')).toBeLessThanOrEqual(1)
  })

  it('castiga sequências, repetições e palavras óbvias', () => {
    expect(passwordStrength('benfica2026')).toBeLessThanOrEqual(1)
    expect(passwordStrength('aaaaaaaaa1')).toBeLessThanOrEqual(1)
    expect(passwordStrength('abcd123456')).toBeLessThanOrEqual(1)
  })

  it('castiga o email ou o nome', () => {
    expect(passwordStrength('hugomartins7', ['hugo.martins@exemplo.pt'])).toBeLessThan(
      passwordStrength('hugomartins7'),
    )
  })

  it('boa ou forte com comprimento e variedade', () => {
    expect(passwordStrength('Trocar7Repetidos')).toBeGreaterThanOrEqual(3)
    expect(passwordStrength('saqueta-verde-Gil-42-onze')).toBe(4)
  })
})
