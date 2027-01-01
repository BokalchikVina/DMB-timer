// Рекламный блок a-ads (рекламная сеть a-ads.com).
//
// Вставляем НАСТОЯЩИЙ iframe a-ads, а не рисуем картинку: так показы и клики
// уходят в сеть и регистрируются на стороне a-ads (id блока 2467756, формат 320×50).
//
// Кадр создаётся императивно, потому что React срезал бы нестандартный атрибут
// `data-aa`, по которому a-ads узнаёт блок. При каждом монтировании кадр
// пересоздаётся — это и есть новый запрос к сети.
//
// Если сеть недоступна или кадр не поднялся за несколько секунд — показываем
// аккуратную подложку «Реклама», чтобы место не пустовало и не выглядело сломанным.
import { useEffect, useRef, useState } from 'react'

const AADS_ID = '2467756'
const AADS_SIZE = '320x50'
/** Протокол-относительный src из кода a-ads; в приложении схема https, поэтому фиксируем https. */
const AADS_SRC = `https://ad.a-ads.com/${AADS_ID}/?size=${AADS_SIZE}`

export function AAds({ className = '' }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    setFailed(false)
    host.replaceChildren()

    const frame = document.createElement('iframe')
    frame.setAttribute('data-aa', AADS_ID)
    frame.setAttribute('scrolling', 'no')
    frame.setAttribute('frameborder', '0')
    frame.title = 'Реклама'
    frame.src = AADS_SRC
    frame.style.cssText =
      'border:0;padding:0;width:320px;height:50px;max-width:100%;overflow:hidden;display:block;margin:auto;background:transparent'
    let loaded = false
    frame.onload = () => {
      loaded = true
    }
    host.appendChild(frame)

    // Если за 6 c кадр так и не поднялся — сеть/сеть рекламы молчит.
    const timer = window.setTimeout(() => {
      if (!loaded) setFailed(true)
    }, 6000)

    return () => {
      window.clearTimeout(timer)
      host.replaceChildren()
    }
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
          className={`pointer-events-none absolute inset-0 flex items-center justify-center gap-2 bg-white/[0.04] text-[11px] font-semibold text-white/35 transition-opacity ${
            failed ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wider">
            Реклама
          </span>
          <span>Служба идёт — время летит</span>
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
