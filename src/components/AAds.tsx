// Рекламный блок a-ads (рекламная сеть a-ads.com).
//
// Вставляем НАСТОЯЩИЙ iframe a-ads, а не рисуем картинку: так показы и клики
// уходят в сеть и регистрируются на стороне a-ads (id блока 2467756, формат 320×50).
//
// Кадр создаётся императивно, потому что React срезал бы нестандартный атрибут
// `data-aa`, по которому a-ads узнаёт блок. При каждом монтировании кадр
// пересоздаётся — это и есть новый запрос к сети.
//
// Почему «реклама не грузится» и что здесь с этим делаем:
//   1. a-ads отдаёт креатив с двух доменов — если первый недоступен (бывает при
//      блокировках у провайдера), автоматически пробуем второй.
//   2. Если кадр не поднялся за несколько секунд — пробуем следующий источник,
//      и только когда оба молчат, показываем подложку.
//   3. На подложке есть кнопка «Обновить» — новый запрос к сети без перезахода
//      в приложение (у a-ads не всегда есть заполнение под конкретное гео/время).
import { useCallback, useEffect, useRef, useState } from 'react'

const AADS_ID = '2467756'
const AADS_SIZE = '320x50'
/** a-ads отдаёт креатив с двух доменов; второй — резерв, если первый недоступен. */
const AADS_SOURCES = [
  `https://ad.a-ads.com/${AADS_ID}/?size=${AADS_SIZE}`,
  `https://acceptable.a-ads.com/${AADS_ID}/?size=${AADS_SIZE}`,
]

export function AAds({ className = '' }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [failed, setFailed] = useState(false)

  // Пересоздаём кадр при смене источника/повторе — каждый раз это новый запрос.
  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    setFailed(false)
    host.replaceChildren()

    const src = AADS_SOURCES[attempt % AADS_SOURCES.length]
    const frame = document.createElement('iframe')
    frame.setAttribute('data-aa', AADS_ID)
    frame.setAttribute('scrolling', 'no')
    frame.setAttribute('frameborder', '0')
    frame.setAttribute('referrerpolicy', 'origin-when-cross-origin')
    frame.title = 'Реклама'
    frame.src = src
    frame.style.cssText =
      'border:0;padding:0;width:320px;height:50px;max-width:100%;overflow:hidden;display:block;margin:auto;background:transparent'
    let loaded = false
    frame.onload = () => {
      loaded = true
    }
    frame.onerror = () => setFailed(true)
    host.appendChild(frame)

    // Если за 7 c кадр так и не поднялся — домен/сеть молчит, пробуем дальше.
    const timer = window.setTimeout(() => {
      if (!loaded) setFailed(true)
    }, 7000)

    return () => {
      window.clearTimeout(timer)
      host.replaceChildren()
    }
  }, [attempt])

  // Пока не исчерпали все источники — на неудаче молча идём к следующему.
  useEffect(() => {
    if (!failed) return
    if (attempt % AADS_SOURCES.length >= AADS_SOURCES.length - 1) return
    const t = window.setTimeout(() => setAttempt((a) => a + 1), 900)
    return () => window.clearTimeout(t)
  }, [failed, attempt])

  const retry = useCallback(() => {
    setFailed(false)
    setAttempt((a) => a + 1)
  }, [])

  return (
    <div className={`pointer-events-auto flex justify-center ${className}`}>
      <div
        className="relative overflow-hidden rounded-xl border border-white/10"
        style={{ width: 320, maxWidth: '100%', height: 50 }}
        aria-label="Реклама"
      >
        <div ref={hostRef} className="absolute inset-0" />

        {/* Подложка: пока кадр грузится, и если он не поднялся — место не пустует. */}
        <div
          className={`absolute inset-0 flex items-center justify-center gap-2 bg-white/[0.04] text-[11px] font-semibold text-white/40 transition-opacity ${
            failed ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wider">
            Реклама
          </span>
          <span>Служба идёт — время летит</span>
          <button
            type="button"
            onClick={retry}
            className="rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/70 transition-transform active:scale-90"
          >
            Обновить
          </button>
        </div>
      </div>
    </div>
  )
}

/**
 * Рекламный блок, встроенный в интерфейс: матовая карточка с подписью «Реклама».
 * Используется в настройках и альбоме — ненавязчиво, в стиле остальных панелей.
 */
export function AdBlock({ className = '' }: { className?: string }) {
  return (
    <div className={`panel rounded-2xl px-3 py-3 ${className}`}>
      <p className="mb-2 px-0.5 text-[10px] font-bold uppercase tracking-wider text-white/30">Реклама</p>
      <AAds />
    </div>
  )
}

export default AAds
