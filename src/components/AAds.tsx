// Рекламный блок a-ads (рекламная сеть a-ads.com).
//
// Вставляем НАСТОЯЩИЙ iframe a-ads, а не рисуем картинку: так показы и клики
// уходят в сеть и регистрируются на стороне a-ads (id блока 2467756, формат 320×50).
//
// Почему раньше было «Connection error» и что изменилось:
//   Домены a-ads у части провайдеров отдаются заглушкой-ошибкой. Кадр при этом
//   формально «загружается», и показать поверх него нормальную подложку нельзя —
//   пользователь видит чужую ошибку внутри рекламного места.
//   Теперь мы СНАЧАЛА проверяем, отвечает ли домен сети (проба `fetch(..., no-cors)`),
//   и монтируем кадр только если сеть реально доступна. Если оба домена молчат —
//   вместо битого кадра показываем аккуратную встроенную карточку (house-promo).
//   Никакой «Connection error» пользователь больше не увидит.
import { useCallback, useEffect, useRef, useState } from 'react'

import { toast } from '@/components/liquid-glass/glass-toast'
import { isAndroidNative } from '@/lib/native'

const AADS_ID = '2467756'
const AADS_SIZE = '320x50'
/** a-ads отдаёт креатив с двух доменов; второй — резерв, если первый недоступен. */
const AADS_SOURCES = [
  `https://ad.a-ads.com/${AADS_ID}/?size=${AADS_SIZE}`,
  `https://acceptable.a-ads.com/${AADS_ID}/?size=${AADS_SIZE}`,
]
const APP_LINK = 'https://bokalchikvina.github.io/DMB-timer/'

/** Жива ли сеть по адресу: `no-cors` не читает ответ, но падает, если домен не отвечает. */
async function reachable(url: string, timeoutMs = 4000): Promise<boolean> {
  const ctrl = new AbortController()
  const timer = window.setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    await fetch(url, { mode: 'no-cors', cache: 'no-store', signal: ctrl.signal })
    return true
  } catch {
    return false
  } finally {
    window.clearTimeout(timer)
  }
}

/** Поделиться приложением: системный «Поделиться» на телефоне, буфер — в браузере. */
async function shareApp() {
  const data = {
    title: 'ДМБ Таймер',
    text: 'Считает дни до дембеля, календарь службы и чат по родам войск. Держи:',
    url: APP_LINK,
  }
  try {
    if (navigator.share) {
      await navigator.share(data)
      return
    }
    await navigator.clipboard.writeText(`${data.text} ${APP_LINK}`)
    toast.success('Ссылка скопирована', { description: 'Отправь сослуживцу в любом мессенджере' })
  } catch {
    /* пользователь отменил — молчим */
  }
}

type Mode = 'probing' | 'live' | 'house'

function WebAds({ className = '' }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const [mode, setMode] = useState<Mode>('probing')
  const [src, setSrc] = useState<string | null>(null)

  const start = useCallback(async () => {
    setMode('probing')
    setSrc(null)
    let live: string | null = null
    for (const s of AADS_SOURCES) {
      if (await reachable(s)) {
        live = s
        break
      }
    }
    if (live) {
      setSrc(live)
      setMode('live')
    } else {
      setMode('house')
    }
  }, [])

  useEffect(() => {
    void start()
  }, [start])

  // Монтируем кадр только в режиме live — и следим, что он реально поднялся.
  useEffect(() => {
    const host = hostRef.current
    if (!host || mode !== 'live' || !src) return
    host.replaceChildren()

    const frame = document.createElement('iframe')
    frame.setAttribute('data-aa', AADS_ID)
    frame.setAttribute('scrolling', 'no')
    frame.setAttribute('frameborder', '0')
    frame.setAttribute('referrerpolicy', 'origin-when-cross-origin')
    frame.title = 'Реклама'
    frame.src = src
    frame.style.cssText =
      'border:0;padding:0;width:320px;height:50px;max-width:100%;overflow:hidden;display:block;margin:auto;background:transparent'
    frame.onerror = () => setMode('house')
    host.appendChild(frame)

    return () => host.replaceChildren()
  }, [mode, src])

  return (
    <div className={`pointer-events-auto flex justify-center ${className}`}>
      <div
        className="relative overflow-hidden rounded-xl border border-white/10"
        style={{ width: 320, maxWidth: '100%', height: 50 }}
        aria-label="Реклама"
      >
        <div ref={hostRef} className="absolute inset-0" />

        {/* Встроенная карточка-промо: когда рекламная сеть недоступна */}
        {mode === 'house' && (
          <button
            type="button"
            onClick={() => void shareApp()}
            className="absolute inset-0 flex items-center gap-2.5 bg-white/[0.05] px-3 text-left"
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-[var(--wave-1)]/40 to-[var(--wave-3)]/30 text-[13px] font-black text-[var(--glow)]">
              Д
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12px] font-bold text-white/85">ДМБ Таймер</span>
              <span className="block truncate text-[10.5px] text-white/45">Поделись с сослуживцем</span>
            </span>
            <span className="shrink-0 rounded-full bg-[var(--glow)]/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--glow)]">
              Поделиться
            </span>
          </button>
        )}

        {/* Пока проверяем сеть — нейтральная заглушка, не пугает текстом ошибки */}
        {mode === 'probing' && (
          <div className="absolute inset-0 flex items-center justify-center gap-2 bg-white/[0.03] text-[11px] font-semibold text-white/35">
            <span className="size-1.5 animate-pulse rounded-full bg-white/40" />
            Реклама
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * Рекламный блок.
 *  • В вебе — настоящий iframe a-ads (см. WebAds выше).
 *  • В Android-приложении — null: рекламу показывает нативный баннер Yandex,
 *    который приклеен к низу экрана (см. YandexAdsPlugin.java и src/App.tsx).
 *    Иначе реклама дублировалась бы.
 */
export function AAds({ className = '' }: { className?: string }) {
  if (isAndroidNative()) return null
  return <WebAds className={className} />
}

/**
 * Рекламный блок, встроенный в интерфейс: матовая карточка с подписью «Реклама».
 * Используется в настройках и альбоме — ненавязчиво, в стиле остальных панелей.
 * В Android-приложении не показывается — там баннер уже висит внизу экрана.
 */
export function AdBlock({ className = '' }: { className?: string }) {
  if (isAndroidNative()) return null
  return (
    <div className={`panel rounded-2xl px-3 py-3 ${className}`}>
      <p className="mb-2 px-0.5 text-[10px] font-bold uppercase tracking-wider text-white/30">Реклама</p>
      <AAds />
    </div>
  )
}

export default AAds
