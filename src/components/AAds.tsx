// Рекламный блок a-ads (рекламная сеть a-ads.com).
//
// Вставляем НАСТОЯЩИЙ iframe a-ads, а не рисуем картинку: так показы и клики
// уходят в сеть и регистрируются на стороне a-ads (id блока 2467756, формат 320×50).
//
// Кадр создаётся императивно, потому что React срезал бы нестандартный атрибут
// `data-aa`, по которому a-ads узнаёт блок. При каждом монтировании кадр
// пересоздаётся — это и есть новый запрос к сети.
import { useEffect, useRef } from 'react'

const AADS_ID = '2467756'
const AADS_SIZE = '320x50'
/** Протокол-относительный src из кода a-ads; в приложении схема https, поэтому фиксируем https. */
const AADS_SRC = `https://ad.a-ads.com/${AADS_ID}/?size=${AADS_SIZE}`

export function AAds({ className = '' }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    host.replaceChildren()
    const frame = document.createElement('iframe')
    frame.setAttribute('data-aa', AADS_ID)
    frame.setAttribute('scrolling', 'no')
    frame.setAttribute('loading', 'lazy')
    frame.setAttribute('referrerpolicy', 'no-referrer-when-downgrade')
    frame.title = 'Рекламный блок'
    frame.src = AADS_SRC
    frame.style.cssText =
      'border:0;padding:0;width:320px;height:50px;max-width:100%;overflow:hidden;display:block;margin:auto'
    host.appendChild(frame)

    return () => {
      host.replaceChildren()
    }
  }, [])

  return (
    <div className={`pointer-events-auto flex justify-center ${className}`}>
      <div
        ref={hostRef}
        className="overflow-hidden rounded-xl border border-white/10 bg-black/40"
        style={{ width: 320, maxWidth: '100%', height: 50 }}
        aria-label="Реклама"
      />
    </div>
  )
}

export default AAds
