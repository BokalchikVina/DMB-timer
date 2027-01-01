// Альбом фотографий со службы.
//
// На телефоне файлы пишутся в скрытую папку внутренней памяти приложения
// (Directory.Data → /data/data/<app>/files/.dmb_album). Такая папка не видна
// в галерее и переживает случайное «почистить фото» — снимки в безопасности.
// В вебе (превью) тот же набор лежит в localStorage.

import { Directory, Filesystem } from '@capacitor/filesystem'

import { isNative } from '@/lib/ads'

const DIR = '.dmb_album'
const WEB_PREFIX = 'dmb.album.'

/** Имя файла внутри скрытой папки — по id метаданных. */
export function photoRef(id: string): string {
  return `${DIR}/${id}.jpg`
}

/** Сохранить фото. Возвращает ссылку (на натив — путь в скрытой папке). */
export async function saveAlbumPhoto(id: string, dataUrl: string): Promise<string> {
  const base64 = dataUrl.split(',')[1] ?? ''
  if (isNative()) {
    await Filesystem.writeFile({
      path: photoRef(id),
      data: base64,
      directory: Directory.Data,
      recursive: true,
    })
    return photoRef(id)
  }
  try {
    localStorage.setItem(WEB_PREFIX + id, dataUrl)
  } catch {
    // Переполнение localStorage — фото реально не сохранилось, сообщаем наверх.
    throw new Error('Хранилище браузера переполнено')
  }
  return `web:${id}`
}

/** Прочитать фото как data URL. `null` — если файла больше нет. */
export async function readAlbumPhoto(id: string): Promise<string | null> {
  if (isNative()) {
    try {
      const res = await Filesystem.readFile({ path: photoRef(id), directory: Directory.Data })
      const data = res.data as unknown
      if (typeof data === 'string') return `data:image/jpeg;base64,${data}`
      // Некоторые версии плагина отдают Blob.
      if (data instanceof Blob) return URL.createObjectURL(data)
      return null
    } catch {
      return null
    }
  }
  return localStorage.getItem(WEB_PREFIX + id)
}

/** Удалить файл фото из хранилища. */
export async function deleteAlbumPhoto(id: string): Promise<void> {
  if (isNative()) {
    try {
      await Filesystem.deleteFile({ path: photoRef(id), directory: Directory.Data })
    } catch {
      /* уже нет — не страшно */
    }
    return
  }
  localStorage.removeItem(WEB_PREFIX + id)
}
