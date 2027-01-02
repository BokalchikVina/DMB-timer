// Жесты свайпа для приложения. Один лёгкий хук на все случаи: движение между
// вкладками, листание календаря, жест «назад» в настройках, фото в просмотре.
//
// Работает на touch-событиях (мобильный — основной сценарий) и аккуратно
// уступает нативу там, где начинается прокрутка или другой контрол: жест
// «зацепится» только если движение уверенно горизонтальное.

import { useCallback, useEffect, useRef, useState } from 'react'

/** Минимальное смещение (px), после которого понимаем, куда ведёт палец. */
const SLOP = 14

export type SwipeDir = 'x' | 'y'

export type SwipeHandlers = {
  /** Включён ли жест (например, выключить, пока идёт анимация). */
  enabled?: boolean
  /** Позволить горизонтальный жест только в эту сторону (для «назад»). */
  allowX?: 'both' | 'positive' | 'negative'
  /**
   * Забрать жест себе и не отдавать родителю. Нужно для вложенных свайпов
   * (календарь внутри экрана): без этого тот же жест поймает и внешний жест
   * переключения вкладок.
   */
  stopPropagation?: boolean
  /** Жест определился как горизонтальный — можно подхватывать. */
  onStart?: () => void
  /** Движение по ходу жеста. `dx`/`dy` — смещение от точки старта. */
  onMove?: (dx: number, dy: number) => void
  /** Палец отпущен (или жест отменён). `vx` — скорость по X в px/ms. */
  onEnd?: (dx: number, dy: number, vx: number) => void
}

/** Возвращает callback-ref, который надо повесить на элемент-зону жеста. */
export function useSwipe<T extends HTMLElement>(handlers: SwipeHandlers) {
  const h = useRef(handlers)
  h.current = handlers
  const [node, setNode] = useState<T | null>(null)

  useEffect(() => {
    if (!node) return
    let id = -1
    let sx = 0
    let sy = 0
    let lx = 0
    let lt = 0
    let vx = 0
    let axis: SwipeDir | null = null

    const blocked = (target: EventTarget | null) => {
      const el = target instanceof Element ? target : null
      if (!el) return true
      // Явный запрет или поле ввода — не перехватываем.
      if (el.closest('[data-swipe-block]')) return true
      if (el.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return true
      return false
    }

    const reset = () => {
      id = -1
      axis = null
      sx = sy = lx = lt = vx = 0
    }

    const onStart = (e: TouchEvent) => {
      if (h.current.enabled === false) return
      // Забираем жест у родителя сразу, ещё до определения оси: иначе внешний
      // свайп тоже «поймает» этот палец и экран поедет дважды.
      if (h.current.stopPropagation) e.stopPropagation()
      if (e.touches.length !== 1) return
      if (blocked(e.target)) return
      const t = e.touches[0]
      id = t.identifier
      sx = t.clientX
      sy = t.clientY
      lx = t.clientX
      lt = e.timeStamp
      vx = 0
      axis = null
    }

    const onMove = (e: TouchEvent) => {
      if (id === -1) return
      const t = [...e.changedTouches].find((x) => x.identifier === id)
      if (!t) return
      const dx = t.clientX - sx
      const dy = t.clientY - sy
      if (axis === null) {
        if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return
        axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
        // Разрешаем горизонталь только в одну сторону (жест «назад»).
        if (axis === 'x') {
          const allow = h.current.allowX ?? 'both'
          if ((allow === 'positive' && dx < 0) || (allow === 'negative' && dx > 0)) {
            axis = 'y' // уступаем нативу
          } else {
            h.current.onStart?.()
          }
        }
      }
      if (axis !== 'x') return
      const dt = e.timeStamp - lt
      if (dt > 0) vx = (t.clientX - lx) / dt
      lx = t.clientX
      lt = e.timeStamp
      if (e.cancelable) e.preventDefault()
      h.current.onMove?.(dx, dy)
    }

    const onEnd = (e: TouchEvent) => {
      if (id === -1) return
      const wasX = axis === 'x'
      const t = [...e.changedTouches].find((x) => x.identifier === id)
      const dx = t ? t.clientX - sx : 0
      const dy = t ? t.clientY - sy : 0
      reset()
      if (wasX) h.current.onEnd?.(dx, dy, vx)
    }

    const onCancel = () => {
      if (axis === 'x') h.current.onEnd?.(0, 0, 0)
      reset()
    }

    node.addEventListener('touchstart', onStart, { passive: true })
    node.addEventListener('touchmove', onMove, { passive: false })
    node.addEventListener('touchend', onEnd, { passive: true })
    node.addEventListener('touchcancel', onCancel, { passive: true })
    return () => {
      node.removeEventListener('touchstart', onStart)
      node.removeEventListener('touchmove', onMove)
      node.removeEventListener('touchend', onEnd)
      node.removeEventListener('touchcancel', onCancel)
    }
  }, [node])

  return useCallback((n: T | null) => setNode(n), [])
}
