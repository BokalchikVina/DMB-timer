// Мост к нативным плагинам Android (см. android/app/src/main/java/ru/dmbtimer/app).
//
// В вебе этих плагинов нет — перед вызовом всегда проверяем платформу
// (isAndroidNative). На iOS/web всё аккуратно деградирует до заглушек.
import { Capacitor, registerPlugin } from '@capacitor/core'

/** Ответ RuStore In-App Update SDK. */
export type RuStoreUpdateInfo = {
  /** Есть ли новая версия в RuStore. */
  available: boolean
  /** Установлено ли приложение именно из RuStore (иначе обновляться нельзя). */
  fromRuStore: boolean
  updateAvailability?: number
  installStatus?: number
}

export type StartUpdateResult = {
  started: boolean
  resultCode?: number
}

export type BannerResult = {
  /** Высота баннера в пикселях (0 — не загрузился). */
  height: number
  loaded: boolean
}

interface RuStoreUpdateNative {
  getUpdateInfo(): Promise<RuStoreUpdateInfo>
  startUpdate(options?: { type?: 'silent' | 'flexible' | 'immediate' }): Promise<StartUpdateResult>
}

interface YandexAdsNative {
  showBanner(options: { adUnitId: string; position?: 'top' | 'bottom' }): Promise<BannerResult>
  hideBanner(): Promise<void>
}

export const RuStoreUpdate = registerPlugin<RuStoreUpdateNative>('RuStoreUpdate')
export const YandexAds = registerPlugin<YandexAdsNative>('YandexAds')

/** Нативная сборка под Android (Capacitor), а не веб/PWA. */
export const isAndroidNative = (): boolean =>
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'
