// Круглый «волнистый» прогресс: кольцо прогресса + жидкость внутри, которая
// поднимается к проценту. Всё на transform — двигаются только волны, без размытий.

const VB = 200
const PERIOD = 100
const AMP = 6

/** Две синусоиды-полуволны, растянутые шире вьюбокса — при сдвиге на −100 шов не виден. */
function wavePath(levelY: number, amp: number): string {
  let d = `M ${-VB} ${levelY}`
  for (let x = -VB; x < VB * 2; x += PERIOD) {
    d += ` q ${PERIOD / 4} ${-amp} ${PERIOD / 2} 0`
    d += ` q ${PERIOD / 4} ${amp} ${PERIOD / 2} 0`
  }
  d += ` L ${VB * 2} ${VB * 3} L ${-VB} ${VB * 3} Z`
  return d
}

export function WaveRing({
  percent,
  size = 208,
  id = 'wr',
}: {
  percent: number
  size?: number
  id?: string
}) {
  const pct = Math.max(0, Math.min(1, percent))
  const level = VB * (1 - pct)

  const R = 92
  const C = 2 * Math.PI * R
  const off = C * (1 - pct)

  return (
    <div className="relative" style={{ width: size, height: size }}>
      {/* жидкость */}
      <svg viewBox={`0 0 ${VB} ${VB}`} className="absolute inset-0 size-full" aria-hidden>
        <defs>
          <clipPath id={`${id}-clip`}>
            <circle cx="100" cy="100" r="86" />
          </clipPath>
          <linearGradient id={`${id}-liq`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--wave-1)" />
            <stop offset="50%" stopColor="var(--wave-2)" />
            <stop offset="100%" stopColor="var(--wave-4)" />
          </linearGradient>
        </defs>
        <circle cx="100" cy="100" r="86" fill="rgba(0,0,0,0.34)" />
        <g clipPath={`url(#${id}-clip)`}>
          <path className="wave-ring-wave-2" d={wavePath(level + 4, 4)} fill={`url(#${id}-liq)`} opacity="0.45" />
          <path className="wave-ring-wave" d={wavePath(level, AMP)} fill={`url(#${id}-liq)`} />
        </g>
      </svg>

      {/* кольцо прогресса */}
      <svg viewBox={`0 0 ${VB} ${VB}`} className="absolute inset-0 size-full -rotate-90" aria-hidden>
        <defs>
          <linearGradient id={`${id}-ring`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--wave-1)" />
            <stop offset="50%" stopColor="var(--wave-2)" />
            <stop offset="100%" stopColor="var(--wave-4)" />
          </linearGradient>
        </defs>
        <circle className="ring-track" cx="100" cy="100" r={R} fill="none" strokeWidth="8" />
        <circle
          className="ring-fill"
          cx="100"
          cy="100"
          r={R}
          fill="none"
          stroke={`url(#${id}-ring)`}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={off}
        />
      </svg>

      {/* центр */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-[46px] leading-none font-extrabold tracking-tight text-white [text-shadow:0_4px_24px_rgba(0,0,0,0.55)]">
          {Math.round(pct * 100)}
          <span className="text-[20px] text-white/60">%</span>
        </span>
        <span className="mt-1.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-white/50">
          пройдено
        </span>
      </div>
    </div>
  )
}

export default WaveRing
