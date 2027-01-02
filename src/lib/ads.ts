// Определение платформы: нативная сборка (Capacitor) или веб/PWA.
//
// Реклама:
//   • В вебе — блок a-ads (components/AAds.tsx), работает прямо в браузере.
//   • В Android-приложении — нативный баннер Yandex Mobile Ads с медиацией
//     VK Ads (см. YandexAdsPlugin.java). Идентификатор блока задаётся ниже.

type Platform = 'android' | 'ios' | 'web'

/**
 * Идентификатор рекламного блока в Яндекс.Рекламе (РСЯ).
 *
 * Сейчас стоит демо-блок `demo-banner-yandex` — он показывает тестовую рекламу
 * и позволяет проверить интеграцию без аккаунта. Перед публикацией замени на
 * реальный ID из кабинета Яндекс.Рекламы (Монетизация → Приложения → блок).
 */
export const YANDEX_BANNER_ID = 'demo-banner-yandex'

/** Определяет платформу: нативная (Capacitor) или веб. */
export function platform(): Platform {
  const cap = (globalThis as { Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string } })
    .Capacitor
  if (!cap?.isNativePlatform?.()) return 'web'
  return cap.getPlatform?.() === 'ios' ? 'ios' : 'android'
}

export const isNative = (): boolean => platform() !== 'web'
