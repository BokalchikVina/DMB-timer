// Прогресс службы. Переосмыслен с нуля: числа вынесены НАД полосой, чтобы ничего
// не наезжало и не обрезалось, а внутри — один лёгкий слой: плавно текущий градиент
// и одна волна у кромки. Никаких размытых свечений — только чистое стекло и цвет.

import { daysWord } from '@/lib/dmb'

const PERIOD = 200
const WIDTH = 1600
const AMP = 20
const MID = 44

/** Плавная синусоида из дуг, замкнутая вниз — заливка кромки волны. */
function wavePath(mid: number, amp: number, phase = 0): string {
  let d = `M0 ${mid}`
  for (let x = -PERIOD; x < WIDTH + PERIOD; x += PERIOD) {
    const o = x + phase
    d += ` Q ${o + PERIOD * 0.25} ${mid - amp} ${o + PERIOD * 0.5} ${mid}`
    d += ` Q ${o + PERIOD * 0.75} ${mid + amp} ${o + PERIOD} ${mid}`
  }
  return `${d} L ${WIDTH + PERIOD} 120 L 0 120 Z`
}

const WAVE = wavePath(MID, AMP)

export function WaveProgress({
  percent,
  daysLeft,
  totalDays,
}: {
  percent: number
  daysLeft: number
  totalDays?: number
}) {
  const pct = Math.max(0, Math.min(1, percent))
  const shown = pct * 100
  const label = shown >= 99.95 ? '100' : shown.toFixed(1)
  const passed = Math.round(pct * (totalDays ?? 0))

  return (
    <div className="relative">
      {/* Шапка: подпись слева, процент справа — вне полосы. */}
      <div className="mb-3 flex items-end justify-between">
        <div>
          <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-white/45">
            Прогресс службы
          </p>
          <p className="mt-1 text-[12.5px] font-semibold text-white/60">
            {daysLeft > 0 ? `осталось ${daysLeft} ${daysWord(daysLeft)}` : 'дембель наступил'}
          </p>
        </div>
        <div className="flex items-baseline gap-1 font-display font-extrabold tracking-tight text-white">
          <span className="text-[34px] leading-none">{label}</span>
          <span className="text-[16px] leading-none text-white/55">%</span>
        </div>
      </div>

      {/* Полоса: стеклянный жёлоб, внутри — градиент и волна. */}
      <div className="relative h-[54px] w-full overflow-hidden rounded-full border border-white/12 bg-black/45 shadow-[inset_0_2px_14px_rgba(0,0,0,0.6)]">
        <div
          className="absolute inset-y-0 left-0 overflow-hidden rounded-full transition-[width] duration-[1200ms] ease-out"
          style={{ width: `${pct * 100}%` }}
        >
          <div className="wave-grad" />

          <svg className="wave-svg" viewBox={`0 0 ${WIDTH} 120`} preserveAspectRatio="none" aria-hidden>
            <path d={WAVE} fill="rgba(255,255,255,0.32)" />
          </svg>

          {/* мягкий верхний блик — статичный, без анимации */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent" />
          {/* чистая кромка прогресса */}
          <div className="pointer-events-none absolute inset-y-[6px] right-[2px] w-px rounded-full bg-white/70" />
        </div>

        {/* отметки 25 / 50 / 75 */}
        {[0.25, 0.5, 0.75].map((t) => (
          <div
            key={t}
            className="absolute top-1/2 h-3.5 w-px -translate-y-1/2 bg-white/18"
            style={{ left: `${t * 100}%` }}
          />
        ))}

        {/* стеклянный блик по всей полосе */}
        <div className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-b from-white/12 via-transparent to-black/25" />
        <div className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/12" />
      </div>

      {/* Подписи краёв — под полосой, с отступами, чтобы не обрезались. */}
      <div className="mt-2.5 flex items-center justify-between px-1 text-[11px] font-semibold uppercase tracking-wider text-white/45">
        <span>Призыв</span>
        {totalDays ? (
          <span className="text-white/60">
            {passed} / {totalDays} дн.
          </span>
        ) : (
          <span className="text-white/60">{daysLeft > 0 ? `−${daysLeft} дн.` : 'Дембель'}</span>
        )}
        <span>Дембель</span>
      </div>
    </div>
  )
}
