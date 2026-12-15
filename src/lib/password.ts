/**
 * Regras da palavra-passe das contas de email (registo, mudar e recuperar).
 *
 * A app pede 10 ou mais caracteres com pelo menos uma letra e um número. No Firebase
 * (Authentication > Settings > Password policy) fica o mesmo do lado do servidor: mínimo 10 e
 * "número obrigatório" (o Firebase não tem "uma letra qualquer", só minúscula ou maiúscula, por
 * isso a regra da letra fica só aqui). Quem já tem conta continua a entrar com a que tem.
 */
export const PASSWORD_MIN = 10

export interface PasswordRule {
  id: 'length' | 'letter' | 'number'
  label: string
  ok: boolean
}

export function passwordRules(pw: string): PasswordRule[] {
  return [
    {
      id: 'length',
      label: `${PASSWORD_MIN} ou mais caracteres`,
      ok: [...pw].length >= PASSWORD_MIN,
    },
    { id: 'letter', label: 'Pelo menos uma letra', ok: /\p{L}/u.test(pw) },
    { id: 'number', label: 'Pelo menos um número', ok: /\p{N}/u.test(pw) },
  ]
}

/** Palavras-passe que toda a gente tenta primeiro (e variações com números). */
const COMMON = [
  'password',
  'palavrapasse',
  'qwerty',
  'azerty',
  'abc123',
  'iloveyou',
  'benfica',
  'sporting',
  'fcporto',
  'porto',
  'braga',
  'futebol',
  'caderneta',
  'cromos',
  'portugal',
  'admin',
  'welcome',
  'letmein',
]

export type Strength = 0 | 1 | 2 | 3 | 4

export const STRENGTH_LABEL: Record<Strength, string> = {
  0: 'Muito fraca',
  1: 'Fraca',
  2: 'Razoável',
  3: 'Boa',
  4: 'Forte',
}

/**
 * Força aproximada (0 a 4): comprimento e variedade, com castigo para sequências (1234, abcd),
 * repetições (aaaa), palavras óbvias e o próprio email ou nome.
 */
export function passwordStrength(pw: string, personal: string[] = []): Strength {
  if (!pw) return 0
  const chars = [...pw]
  const len = chars.length
  const lower = pw.toLowerCase()

  let classes = 0
  if (/\p{Ll}/u.test(pw)) classes++
  if (/\p{Lu}/u.test(pw)) classes++
  if (/\p{N}/u.test(pw)) classes++
  if (/[^\p{L}\p{N}]/u.test(pw)) classes++

  let score = 0
  if (len >= PASSWORD_MIN) score++
  if (len >= 14) score++
  if (len >= 18) score++
  if (classes >= 2) score++
  if (classes >= 3) score++

  const unique = new Set(chars).size
  if (unique <= 3 || unique / len < 0.4) score -= 2
  if (hasRun(lower, 4)) score -= 1
  const words = [...COMMON, ...personal.flatMap(personalParts)]
  if (words.some((w) => w.length >= 4 && lower.includes(w))) score -= 2

  if (!passwordRules(pw).every((r) => r.ok)) score = Math.min(score, 1)
  return Math.max(0, Math.min(4, score)) as Strength
}

/** Cumpre as regras (a força é só uma ajuda, não bloqueia). */
export function passwordOk(pw: string) {
  return passwordRules(pw).every((r) => r.ok)
}

function personalParts(s: string) {
  return s
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((p) => p.length >= 4)
}

/** Há uma sequência de `n` caracteres seguidos (1234, abcd, 4321)? */
function hasRun(s: string, n: number) {
  let up = 1
  let down = 1
  for (let i = 1; i < s.length; i++) {
    const d = s.charCodeAt(i) - s.charCodeAt(i - 1)
    up = d === 1 ? up + 1 : 1
    down = d === -1 ? down + 1 : 1
    if (up >= n || down >= n) return true
  }
  return false
}

/** Avisos de conta com palavra-passe antiga e fraca (por aparelho, até a mudar). */
const WEAK_KEY = 'cfc-weak-password'

export function markWeakPassword(uid: string, weak: boolean) {
  try {
    if (weak) localStorage.setItem(`${WEAK_KEY}:${uid}`, '1')
    else localStorage.removeItem(`${WEAK_KEY}:${uid}`)
  } catch {
    // Sem armazenamento (modo privado): fica sem aviso.
  }
}

export function hasWeakPassword(uid: string | undefined) {
  if (!uid) return false
  try {
    return localStorage.getItem(`${WEAK_KEY}:${uid}`) === '1'
  } catch {
    return false
  }
}
