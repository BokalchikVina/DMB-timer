import { HugeiconsIcon } from '@hugeicons/react'
import { Add01Icon, Cancel01Icon, Delete02Icon, Image01Icon, Shield01Icon } from '@hugeicons/core-free-icons'
import { useCallback, useEffect, useRef, useState } from 'react'

import { GlassButton } from '@/components/liquid-glass'
import { toast } from '@/components/liquid-glass/glass-toast'
import { AdBlock } from '@/components/AAds'
import { Empty, SectionTitle } from '@/components/bits'
import { deleteAlbumPhoto, readAlbumPhoto, saveAlbumPhoto } from '@/lib/album'
import { fileToDataUrl } from '@/lib/image'
import { useStore } from '@/lib/store'
import { useSwipe } from '@/lib/useSwipe'
import { uid } from '@/lib/dmb'

export function Album() {
  const { state, addAlbumPhoto, removeAlbumPhoto } = useStore()
  const [thumbs, setThumbs] = useState<Record<string, string | null>>({})
  const [viewer, setViewer] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const album = state.album

  // Подтягиваем картинки из хранилища по метаданным.
  useEffect(() => {
    let alive = true
    void (async () => {
      const entries = await Promise.all(
        album.map(async (p) => [p.id, await readAlbumPhoto(p.id)] as const),
      )
      if (!alive) return
      setThumbs(Object.fromEntries(entries))
    })()
    return () => {
      alive = false
    }
  }, [album])

  const add = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setBusy(true)
    let added = 0
    let failed = 0
    try {
      for (const file of Array.from(files).slice(0, 20)) {
        // Тип у файла бывает пустым (системный пикер Android) — по нему не отбраковываем.
        if (file.type && !file.type.startsWith('image/')) continue
        try {
          const dataUrl = await fileToDataUrl(file, 1400, 0.82)
          // Сначала пишем файл, только потом метаданные — чтобы не было «битых» записей.
          const id = uid('ph')
          await saveAlbumPhoto(id, dataUrl)
          addAlbumPhoto({ id, name: file.name || 'photo.jpg', addedAt: Date.now() })
          added += 1
        } catch (err) {
          failed += 1
          console.error('Не удалось добавить фото в альбом:', err)
        }
      }
    } finally {
      setBusy(false)
    }
    if (added > 0) {
      toast.success(`Добавлено: ${added}`, { description: 'Хранятся в защищённой папке приложения' })
    } else if (failed > 0) {
      toast.error('Не получилось добавить фото', { description: 'Файл повреждён или формат не поддерживается' })
    } else {
      toast.error('Выбери изображения')
    }
  }

  const remove = async (id: string) => {
    await deleteAlbumPhoto(id)
    removeAlbumPhoto(id)
    setViewer(null)
    toast('Фото удалено')
  }

  const currentId = viewer ? album.find((p) => p.id === viewer) : null

  // ── Свайп по фото в полноэкранном просмотре: влево/вправо — соседнее ──────
  const idx = viewer ? album.findIndex((p) => p.id === viewer) : -1
  const photoRef = useRef<HTMLDivElement | null>(null)
  const photoAnim = useRef(false)
  const [photoDrag, setPhotoDrag] = useState(false)

  const setPhoto = useSwipe<HTMLDivElement>({
    stopPropagation: true,
    onStart: () => {
      const el = photoRef.current
      if (!el || photoAnim.current) return
      el.style.transition = 'none'
      el.style.willChange = 'transform'
      setPhotoDrag(true)
    },
    onMove: (dx) => {
      const el = photoRef.current
      if (!el || photoAnim.current) return
      el.style.transform = `translate3d(${dx}px,0,0)`
      el.style.opacity = `${Math.max(0.6, 1 - Math.abs(dx) / 900)}`
    },
    onEnd: (dx, _dy, vx) => {
      const el = photoRef.current
      setPhotoDrag(false)
      if (!el) return
      const w = window.innerWidth || 360
      const commit = (Math.abs(dx) > w * 0.22 || Math.abs(vx) > 0.45) && Math.abs(dx) > 44
      const dir = dx < 0 ? 1 : -1
      const ni = idx + dir
      photoAnim.current = true

      if (!commit || ni < 0 || ni >= album.length) {
        el.style.transition = `transform 240ms var(--ease-spring), opacity 240ms var(--ease-out)`
        el.style.transform = 'translate3d(0,0,0)'
        el.style.opacity = '1'
        window.setTimeout(() => {
          el.style.transition = ''
          el.style.transform = ''
          el.style.opacity = ''
          el.style.willChange = ''
          photoAnim.current = false
        }, 260)
        return
      }

      el.style.transition = `transform 240ms var(--ease-in-out), opacity 240ms var(--ease-out)`
      el.style.transform = `translate3d(${dx < 0 ? -w : w}px,0,0)`
      el.style.opacity = '0'
      window.setTimeout(() => {
        setViewer(album[ni].id)
        el.style.transition = 'none'
        el.style.transform = `translate3d(${dx < 0 ? w : -w}px,0,0)`
        requestAnimationFrame(() => {
          el.style.transition = `transform 240ms var(--ease-out), opacity 240ms var(--ease-out)`
          el.style.transform = 'translate3d(0,0,0)'
          el.style.opacity = '1'
          window.setTimeout(() => {
            el.style.transition = ''
            el.style.transform = ''
            el.style.opacity = ''
            el.style.willChange = ''
            photoAnim.current = false
          }, 260)
        })
      }, 240)
    },
  })

  const attachPhoto = useCallback(
    (n: HTMLDivElement | null) => {
      photoRef.current = n
      setPhoto(n)
    },
    [setPhoto],
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="rise">
        <SectionTitle
          action={
            <GlassButton
              size="sm"
              icon={<HugeiconsIcon icon={Add01Icon} />}
              onClick={() => inputRef.current?.click()}
            >
              {busy ? 'Грузим…' : 'Добавить'}
            </GlassButton>
          }
        >
          Альбом службы
        </SectionTitle>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            void add(e.target.files)
            e.target.value = ''
          }}
        />

        <div className="panel flex items-center gap-3 rounded-[22px] p-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/6 text-[var(--glow)]">
            <HugeiconsIcon icon={Shield01Icon} size={17} />
          </div>
          <p className="text-[12px] leading-snug text-white/55">
            Снимки лежат в скрытой папке приложения и не попадают в галерею — случайно не удалишь. Всё бесплатно.
          </p>
        </div>
      </div>

      {album.length === 0 ? (
        <div className="rise" style={{ '--d': '0.06s' } as never}>
          <Empty
            icon={<HugeiconsIcon icon={Image01Icon} size={22} />}
            title="Альбом пока пуст"
            text="Добавляй фото со службы: часть, сослуживцы, посылки из дома. Хранение и просмотр бесплатны."
          />
        </div>
      ) : (
        <div className="rise grid grid-cols-3 gap-2" style={{ '--d': '0.06s' } as never}>
          {album.map((p) => {
            const thumb = thumbs[p.id]
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setViewer(p.id)}
                className="relative aspect-square overflow-hidden rounded-2xl border border-white/10 bg-black/30 transition-transform active:scale-[0.97]"
              >
                {thumb ? (
                  <img src={thumb} alt={p.name} loading="lazy" className="size-full object-cover" />
                ) : (
                  <div className="grid size-full place-items-center text-white/25">
                    <HugeiconsIcon icon={Image01Icon} size={22} />
                  </div>
                )}
              </button>
            )
          })}
        </div>
      )}

      {/* Просмотр на весь экран */}
      {viewer && currentId && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/92 backdrop-blur-sm">
          <div className="safe-t flex items-center justify-between px-4 pb-2">
            <p className="truncate text-[13px] font-semibold text-white/70">{currentId.name}</p>
            <div className="flex items-center gap-2">
              <GlassButton
                size="md"
                icon={<HugeiconsIcon icon={Delete02Icon} />}
                aria-label="Удалить фото"
                onClick={() => void remove(currentId.id)}
              />
              <GlassButton size="md" icon={<HugeiconsIcon icon={Cancel01Icon} />} aria-label="Закрыть" onClick={() => setViewer(null)} />
            </div>
          </div>
          <div
            ref={attachPhoto}
            className={`flex flex-1 items-center justify-center px-3 pb-6 ${photoDrag ? '[touch-action:pan-y]' : ''}`}
          >
            {thumbs[currentId.id] ? (
              <img
                src={thumbs[currentId.id] as string}
                alt={currentId.name}
                className="max-h-full max-w-full rounded-2xl object-contain"
              />
            ) : (
              <p className="text-white/50">Файл не найден</p>
            )}
          </div>
        </div>
      )}

      {/* Реклама — встроена в ленту, в стиле панелей */}
      <div className="rise" style={{ '--d': '0.09s' } as never}>
        <AdBlock />
      </div>

      <div className="h-2" />
    </div>
  )
}

export default Album
