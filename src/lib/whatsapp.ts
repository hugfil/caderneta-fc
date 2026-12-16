// Contacto opcional para combinar trocas aceites (WhatsApp). Funções puras, testadas em
// whatsapp.test.ts. Só telemóveis portugueses (9 dígitos a começar por 9); o número guarda-se
// com o indicativo, só com dígitos (ex.: 351912345678).

/**
 * O que a pessoa escreve no campo do telemóvel, reduzido aos 9 dígitos do número português:
 * tira espaços e traços, e o indicativo (+351 ou 00351) se vier colado à frente.
 */
export function phoneDigits(input: string) {
  let s = input.replace(/\D/g, '')
  if (s.length > 9) s = s.replace(/^(00)?351/, '')
  return s.slice(0, 9)
}

/** Só telemóveis portugueses: 9 dígitos a começar por 9. */
export const isMobile = (digits: string) => /^9\d{8}$/.test(digits)

/** Erro a mostrar enquanto se escreve (vazio se, até agora, está tudo bem). */
export function phoneError(digits: string) {
  if (digits && digits[0] !== '9') return 'O número tem de começar por 9.'
  if (digits.length === 9 && !isMobile(digits)) return 'O número tem de ter 9 dígitos.'
  return ''
}

/** Número a guardar (com o indicativo 351), ou null se não for um telemóvel válido. */
export function normalizePhone(input: string): string | null {
  const d = phoneDigits(input)
  return isMobile(d) ? `351${d}` : null
}

/** "912 345 678" enquanto se escreve. */
export const groupPhone = (digits: string) => digits.replace(/(\d{3})(?=\d)/g, '$1 ')

/** "+351 912 345 678" (números antigos de outros países: "+44 7700900123"). */
export function formatPhone(digits: string) {
  if (/^3519\d{8}$/.test(digits))
    return `+351 ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9)}`
  return `+${digits}`
}

/** Link que abre a conversa no WhatsApp (app ou web) com o texto já escrito. */
export function waLink(digits: string, text: string) {
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}

const list = (ns: string[]) => ns.map((n) => `#${n}`).join(' ')

/** Primeira mensagem, do ponto de vista de quem a envia. "Ana aqui" não pede género. */
export function tradeMessage(p: {
  myName: string
  otherName: string
  albumName: string
  give: string[]
  receive: string[]
}) {
  return [
    `Olá${p.otherName ? `, ${p.otherName}` : ''}! ${p.myName} aqui, da troca que combinámos na Caderneta FC (${p.albumName}).`,
    `Eu dou: ${list(p.give) || 'nada, é oferta 🎁'}`,
    `Tu dás: ${list(p.receive) || 'nada, é oferta 🎁'}`,
    'Quando e onde nos encontramos?',
  ].join('\n')
}
