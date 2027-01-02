// Обновления «изнутри приложения».
//
// Приложение само периодически спрашивает у GitHub, не вышел ли новый релиз
// (repos/BokalchikVina/DMB-timer/releases/latest), сравнивает версию с текущей
// и, если появилась новее, предлагает скачать свежий APK прямо из приложения.
// Никаких сторонних серверов и пушей — только публичный GitHub API.
import { Browser } from '@capacitor/browser'
import { Capacitor } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'

import { RuStoreUpdate, isAndroidNative } from '@/lib/native'

/** Текущая версия сборки. Держим в одном месте вместе с package.json/build.gradle. */
export const APP_VERSION = '1.3.0'

const REPO = 'BokalchikVina/DMB-timer'
const RELEASES_API = `https://api.github.com/repos/${REPO}/releases/latest`
const REL_PAGE = `https://github.com/${REPO}/releases`
/** Как часто фоновая проверка ходит в сеть (не чаще раза в сутки). */
const CHECK_EVERY_MS = 24 * 60 * 60 * 1000
const LS_LAST = 'dmb.update.checked'
const LS_LATEST = 'dmb.update.latest'

export type UpdateInfo = {
  /** Версия, установленная сейчас. */
  current: string
  /** Последняя опубликованная версия. */
  latest: string
  /** Есть ли что скачать. */
  hasUpdate: boolean
  /** Прямая ссылка на APK из релиза (если к релизу приложен файл). */
  apkUrl: string | null
  /** Страница релиза на GitHub — запасной вариант, если APK не приложен. */
  pageUrl: string
  /** Короткое описание изменений. */
  notes: string
}

/** Сравнивает версии вида «1.2.3». Больше 0 — `a` новее `b`. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0)
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0)
  const len = Math.max(pa.length, pb.length)
  for (let i = 0; i < len; i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (d !== 0) return d
  }
  return 0
}

/** Версия установленного APK на телефоне, а в браузере — версия веб-сборки. */
export async function currentVersion(): Promise<string> {
  if (Capacitor.isNativePlatform()) {
    try {
      const info = await CapApp.getInfo()
      if (info?.version) return info.version.replace(/^v/i, '')
    } catch {
      /* старые сборки без плагина — падаем на константу */
    }
  }
  return APP_VERSION
}

/** Один запрос к GitHub за последним релизом. `null` — сеть недоступна. */
export async function checkForUpdate(): Promise<UpdateInfo | null> {
  try {
    const res = await fetch(RELEASES_API, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
    })
    if (!res.ok) return null
    const data = (await res.json()) as {
      tag_name?: string
      html_url?: string
      body?: string
      assets?: Array<{ name?: string; browser_download_url?: string }>
    }
    const latest = String(data.tag_name ?? '').replace(/^v/i, '')
    if (!latest) return null

    const apk = (data.assets ?? []).find((a) => String(a.name ?? '').toLowerCase().endsWith('.apk'))
    const current = await currentVersion()
    const info: UpdateInfo = {
      current,
      latest,
      hasUpdate: compareVersions(latest, current) > 0,
      apkUrl: apk?.browser_download_url ?? null,
      pageUrl: data.html_url ?? REL_PAGE,
      notes: String(data.body ?? '').slice(0, 300),
    }
    try {
      localStorage.setItem(LS_LATEST, JSON.stringify({ ...info, at: Date.now() }))
    } catch {
      /* приватный режим — просто не кешируем */
    }
    return info
  } catch {
    return null
  }
}

/** Последний известный результат проверки (для мгновенного показа в настройках). */
export function cachedUpdate(): UpdateInfo | null {
  try {
    const raw = localStorage.getItem(LS_LATEST)
    if (!raw) return null
    const parsed = JSON.parse(raw) as UpdateInfo & { at?: number }
    return parsed && parsed.latest ? parsed : null
  } catch {
    return null
  }
}

/** Открывает ссылку в системном браузере (на телефоне) или новой вкладке. */
export async function openExternal(url: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      await Browser.open({ url })
      return
    } catch {
      /* нет плагина браузера — попробуем обычным способом */
    }
  }
  window.open(url, '_blank', 'noopener')
}

/**
 * Фоновая проверка при запуске: ходит в сеть не чаще раза в сутки.
 * Возвращает свежую информацию, если есть обновление, иначе `null`.
 */
export async function maybeAutoCheck(): Promise<UpdateInfo | null> {
  let last = 0
  try {
    last = Number(localStorage.getItem(LS_LAST) ?? 0) || 0
  } catch {
    /* ignore */
  }
  if (Date.now() - last < CHECK_EVERY_MS) {
    const cached = cachedUpdate()
    const cur = await currentVersion()
    return cached && compareVersions(cached.latest, cur) > 0 ? cached : null
  }
  try {
    localStorage.setItem(LS_LAST, String(Date.now()))
  } catch {
    /* ignore */
  }
  const info = await checkForUpdate()
  return info?.hasUpdate ? info : null
}

/**
 * Проверка обновления через RuStore In-App Update SDK (только Android-приложение).
 *
 * Работает, когда приложение установлено из RuStore. Возвращает `true`, если
 * в RuStore лежит более новая версия. Во всех остальных случаях (веб, APK с
 * GitHub, RuStore не установлен) тихо возвращает `false`.
 */
export async function rustoreCheck(): Promise<boolean> {
  if (!isAndroidNative()) return false
  try {
    const info = await RuStoreUpdate.getUpdateInfo()
    return !!info?.available
  } catch {
    return false
  }
}

/**
 * Запускает сценарий обновления через RuStore.
 *  • `flexible` (по умолчанию) — RuStore показывает свой диалог, обновление ставится после подтверждения;
 *  • `silent` — скачивание в фоне без диалога RuStore;
 *  • `immediate` — принудительное обновление на весь экран.
 */
export async function rustoreStartUpdate(
  type: 'silent' | 'flexible' | 'immediate' = 'flexible',
): Promise<boolean> {
  if (!isAndroidNative()) return false
  try {
    const res = await RuStoreUpdate.startUpdate({ type })
    return !!res?.started
  } catch {
    return false
  }
}
