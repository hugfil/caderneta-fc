// Partilhar texto: menu nativo do telemóvel (WhatsApp, Telegram…) ou, sem ele, WhatsApp na web.

/** Copia para a área de transferência. Devolve false se o browser não deixar. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Browsers antigos ou sem permissão: seleção num textarea escondido.
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {
      ok = false
    }
    ta.remove()
    return ok
  }
}

export const canShare = () => typeof navigator !== 'undefined' && 'share' in navigator

/** Abre o menu de partilha; sem ele, abre o WhatsApp com o texto. */
export async function shareText(text: string): Promise<'shared' | 'cancelled' | 'whatsapp'> {
  if (canShare()) {
    try {
      await navigator.share({ text })
      return 'shared'
    } catch (err) {
      if ((err as DOMException)?.name === 'AbortError') return 'cancelled'
      // Outro erro (ex.: não suportado para texto): segue para o WhatsApp.
    }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  return 'whatsapp'
}
