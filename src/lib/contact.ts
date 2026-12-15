/** Contacto de quem gere a app (dúvidas, pedidos de acesso e feedback). */
export const CONTACT_EMAIL = 'hello@hugogoncalves.dev'

/** Link mailto com assunto (e texto) já preenchidos. */
export function contactHref(subject: string, body = '') {
  const q = new URLSearchParams({ subject, ...(body ? { body } : {}) })
  return `mailto:${CONTACT_EMAIL}?${q.toString().replace(/\+/g, '%20')}`
}
