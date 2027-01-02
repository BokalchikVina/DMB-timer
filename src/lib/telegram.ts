// Telegram — привязка аккаунта к приложению.
//
// Своего сервера у проекта нет, поэтому привязка хранится локально: в профиле
// лежит @username, а сам Telegram мы используем по прямому назначению —
// открываем профиль бойца, делимся прогрессом в чат и пишем в нужную беседу.
// Всё через публичные ссылки t.me, без токенов и бэкенда.

import { openExternal } from '@/lib/updates'

/** «@nick», «nick», «t.me/nick», «https://telegram.me/nick» → «nick» либо null. */
export function normalizeTelegram(raw: string): string | null {
  let s = raw.trim()
  if (!s) return null
  // Ссылка на профиль → голый ник.
  const m = s.match(/^(?:https?:\/\/)?(?:t(?:elegram)?\.me|telegram\.org)\/(.+)$/i)
  if (m) s = m[1]
  s = s.replace(/^@/, '').split(/[/?#]/)[0].trim()
  // Допустимый ник в Telegram: 5–32 символа, латиница/цифры/подчёркивание.
  return /^[a-zA-Z0-9_]{5,32}$/.test(s) ? s : null
}

/** Ссылка на профиль. */
export function telegramProfileUrl(username: string): string {
  return `https://t.me/${username.replace(/^@/, '')}`
}

/** Красивый @ник для показа. */
export function telegramHandle(username: string): string {
  return `@${username.replace(/^@/, '')}`
}

/** Открыть профиль привязанного аккаунта в Telegram. */
export async function openTelegramProfile(username: string): Promise<void> {
  await openExternal(telegramProfileUrl(username))
}

/** Поделиться текстом (и ссылкой) в любом чате Telegram — штатное окно выбора. */
export async function shareToTelegram(text: string, url?: string): Promise<void> {
  const q = new URLSearchParams()
  if (url) q.set('url', url)
  if (text) q.set('text', text)
  await openExternal(`https://t.me/share/url?${q.toString()}`)
}
