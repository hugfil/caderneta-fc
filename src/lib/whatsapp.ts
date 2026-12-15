// Contacto opcional para combinar trocas aceites (WhatsApp). Funções puras, testadas em
// whatsapp.test.ts. O número guarda-se só com dígitos e indicativo (ex.: 351912345678).

/**
 * Normaliza o que a pessoa escreveu: aceita espaços, traços, "+351", "00351" ou só os 9 dígitos
 * de um telemóvel português (9xx xxx xxx). Devolve null se não parecer um número válido.
 */
export function normalizePhone(input: string): string | null {
  let s = input.trim()
  if (!/^[+\d\s().-]+$/.test(s)) return null
  const plus = s.startsWith('+')
  s = s.replace(/\D/g, '')
  if (!plus && s.startsWith('00')) s = s.slice(2)
  // Sem indicativo: só um telemóvel português de 9 dígitos (ou o número já com 351 à frente).
  else if (!plus) s = /^9\d{8}$/.test(s) ? `351${s}` : s.startsWith('351') ? s : ''
  // Portugal: indicativo 351 + 9 dígitos (telemóveis começam por 9).
  if (s.startsWith('351') && !/^3519\d{8}$/.test(s)) return null
  return /^[1-9]\d{7,14}$/.test(s) ? s : null
}

/** "+351 912 345 678" (outros países: "+44 7700900123"). */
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

/** Primeira mensagem, do ponto de vista de quem a envia. */
export function tradeMessage(p: {
  myName: string
  albumName: string
  give: string[]
  receive: string[]
}) {
  return [
    `Olá! Sou ${p.myName}, da Caderneta FC. Sobre a nossa troca na ${p.albumName}:`,
    `eu dou ${list(p.give) || 'nada'}`,
    `tu dás ${list(p.receive) || 'nada'}`,
    'Quando e onde combinamos?',
  ].join('\n')
}
