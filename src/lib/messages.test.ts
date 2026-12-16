import { describe, expect, it } from 'vitest'
import { contactEmail, deviceLabel, versionLabel } from './contact'
import { inviteText } from './messages'

describe('email de contacto', () => {
  it('leva o nome no assunto e os dados da conta no fim', () => {
    const { subject, body } = contactEmail(
      'Feedback',
      'Escreve aqui.',
      { name: 'Ana Silva', email: 'ana@exemplo.pt', uid: 'abc123', album: 'Liga 26/27' },
      { device: 'Android · Chrome', theme: 'escuro', version: '16 dez 2026' },
    )
    expect(subject).toBe('Caderneta FC · Feedback de Ana Silva')
    expect(body).toContain('(Escreve aqui.)')
    expect(body).toContain('Email da conta: ana@exemplo.pt')
    expect(body).toContain('ID: abc123')
    expect(body).toContain('Caderneta: Liga 26/27')
    expect(body).toContain('Aparelho: Android · Chrome · tema escuro')
    expect(body.trimEnd().endsWith('App: versão de 16 dez 2026')).toBe(true)
  })
  it('sem nome nem caderneta', () => {
    const { subject, body } = contactEmail(
      'Os meus dados',
      'x',
      { email: 'a@b.pt', uid: 'u' },
      { device: 'd', theme: 'claro', version: 'v' },
    )
    expect(subject).toBe('Caderneta FC · Os meus dados')
    expect(body).not.toContain('Caderneta:')
  })
  it('aparelho e versão', () => {
    const android =
      'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'
    expect(deviceLabel(android)).toBe('Android · Chrome')
    expect(versionLabel('2026-12-16T19:00:00Z')).toBe('16 dez 2026')
  })
})

describe('convite', () => {
  it('diz com que email entrar', () => {
    const t = inviteText('ana@exemplo.pt', 'https://caderneta-fc.web.app')
    expect(t).toContain('Entra em https://caderneta-fc.web.app com o email ana@exemplo.pt')
  })
})
