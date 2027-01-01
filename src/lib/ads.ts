// Определение платформы: нативная сборка (Capacitor) или веб/PWA.
//
// Реклама в приложении — блок a-ads (см. components/AAds.tsx), он работает и в
// вебе, и в нативной WebView, поэтому отдельного нативного рекламного SDK нет.

type Platform = 'android' | 'ios' | 'web'

/** Определяет платформу: нативная (Capacitor) или веб. */
export function platform(): Platform {
  const cap = (globalThis as { Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string } })
    .Capacitor
  if (!cap?.isNativePlatform?.()) return 'web'
  return cap.getPlatform?.() === 'ios' ? 'ios' : 'android'
}

export const isNative = (): boolean => platform() !== 'web'
