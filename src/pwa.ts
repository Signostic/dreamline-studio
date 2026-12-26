export type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function isStandaloneDisplay(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    ('standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
  )
}

let registered = false
let refreshing = false

export function registerStudioWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator) || registered) return
  registered = true

  const hadController = Boolean(navigator.serviceWorker.controller)

  const watch = (registration: ServiceWorkerRegistration) => {
    const ping = () => {
      void registration.update()
    }
    ping()
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') ping()
    })
  }

  const register = () => {
    void navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, {
        scope: import.meta.env.BASE_URL,
        updateViaCache: 'none',
      })
      .then(watch)
  }

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || refreshing) return
    refreshing = true
    window.dispatchEvent(new Event('dreamline-sw-update'))
    window.location.reload()
  })

  if (document.readyState === 'complete') register()
  else window.addEventListener('load', register)
}
