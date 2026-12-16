/** Contacto de quem gere a app (dúvidas, pedidos de acesso e feedback). */
export const CONTACT_EMAIL = 'hello@hugogoncalves.dev'

/** Remetente dos emails do Firebase Auth (confirmar conta, recuperar palavra-passe). */
export const SENDER = 'noreply@caderneta-fc.firebaseapp.com'

/** Link mailto com assunto (e texto) já preenchidos. */
export function contactHref(subject: string, body = '') {
  const q = new URLSearchParams({ subject, ...(body ? { body } : {}) })
  return `mailto:${CONTACT_EMAIL}?${q.toString().replace(/\+/g, '%20')}`
}

/** Quem escreve: vai no assunto e num bloco no fim do email, para o admin saber quem é. */
export interface Sender {
  name?: string | null
  email?: string | null
  uid?: string | null
  album?: string | null
}

/** "Android · Chrome", a partir do user agent (só o essencial). */
export function deviceLabel(ua: string) {
  const os = /Android/.test(ua)
    ? 'Android'
    : /iPhone|iPad|iPod/.test(ua)
      ? 'iPhone/iPad'
      : /Windows/.test(ua)
        ? 'Windows'
        : /Mac OS X|Macintosh/.test(ua)
          ? 'Mac'
          : /Linux/.test(ua)
            ? 'Linux'
            : 'Outro'
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /SamsungBrowser/.test(ua)
      ? 'Samsung Internet'
      : /Firefox|FxiOS/.test(ua)
        ? 'Firefox'
        : /Chrome|CriOS/.test(ua)
          ? 'Chrome'
          : /Safari/.test(ua)
            ? 'Safari'
            : 'outro browser'
  return `${os} · ${browser}`
}

/** Data da publicação da app, ex. "16 dez 2026". */
export function versionLabel(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'desconhecida'
  const m = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  return `${d.getDate()} ${m[d.getMonth()]} ${d.getFullYear()}`
}

/**
 * Assunto e texto de um email de contacto com sessão iniciada:
 *   Caderneta FC · Feedback de Ana Silva
 * O corpo deixa espaço para a mensagem e acaba com os dados da conta.
 */
export function contactEmail(
  topic: string,
  prompt: string,
  s: Sender,
  env: { device: string; theme: string; version: string },
) {
  const name = s.name?.trim()
  const subject = `Caderneta FC · ${topic}${name ? ` de ${name}` : ''}`
  const lines = [
    'Olá!',
    '',
    `(${prompt})`,
    '',
    '',
    '',
    '— Não apagues as linhas abaixo: ajudam a perceber o teu caso —',
    `Nome: ${name || '(sem nome)'}`,
    `Email da conta: ${s.email || '(sem email)'}`,
    `ID: ${s.uid || '(sem ID)'}`,
    ...(s.album ? [`Caderneta: ${s.album}`] : []),
    `Aparelho: ${env.device} · tema ${env.theme}`,
    `App: versão de ${env.version}`,
  ]
  return { subject, body: lines.join('\n') }
}

/** O mesmo, com os dados deste aparelho, já em link mailto. */
export function contactHrefFor(topic: string, prompt: string, s: Sender) {
  const theme = document.documentElement.dataset.theme === 'light' ? 'claro' : 'escuro'
  const { subject, body } = contactEmail(topic, prompt, s, {
    device: deviceLabel(navigator.userAgent),
    theme,
    version: versionLabel(__BUILD_DATE__),
  })
  return contactHref(subject, body)
}
