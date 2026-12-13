import { registerSW } from 'virtual:pwa-register'

/**
 * Service worker da PWA. Com registerType "autoUpdate", quando sai uma versão nova a página
 * recarrega sozinha assim que ela fica ativa: antes, a primeira visita depois de um deploy
 * mostrava a versão em cache e só a seguinte trazia a nova.
 * Com a app aberta muito tempo (ex.: instalada no telemóvel), procura atualizações de hora a hora.
 */
registerSW({
  immediate: true,
  onRegisteredSW(_url, registration) {
    if (!registration) return
    setInterval(
      () => {
        if (navigator.onLine) registration.update().catch(() => undefined)
      },
      60 * 60 * 1000,
    )
  },
})
