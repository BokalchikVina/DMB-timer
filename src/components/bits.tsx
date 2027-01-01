import type { ReactNode } from 'react'

/** Плашка-чип для мелких подписей. Обычный элемент, не стекло. */
export function Chip({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-white/75 backdrop-blur-md ${className}`}
    >
      {children}
    </span>
  )
}

/** Панель со статистикой. Панели — плоские, стекло остаётся за контролами. */
export function StatCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string
  value: ReactNode
  sub?: string
  accent?: boolean
}) {
  return (
    <div className="panel min-w-0 flex-1 rounded-3xl p-3.5">
      <p className="truncate text-[10.5px] font-semibold uppercase tracking-wider text-white/45">{label}</p>
      <p
        className={`mt-1.5 font-display text-[21px] font-bold leading-none ${
          accent ? 'text-[var(--glow)]' : 'text-white'
        }`}
      >
        {value}
      </p>
      {sub && <p className="mt-1 truncate text-[11px] text-white/45">{sub}</p>}
    </div>
  )
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2.5 flex items-center justify-between px-1">
      <h2 className="font-display text-[14px] font-bold tracking-tight text-white/90">{children}</h2>
      {action}
    </div>
  )
}

/** Пустое состояние. */
export function Empty({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div className="panel flex flex-col items-center gap-2 rounded-3xl px-6 py-10 text-center">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-white/5 text-[var(--glow)]">{icon}</div>
      <p className="font-display text-[15px] font-bold text-white">{title}</p>
      <p className="max-w-[24ch] text-[12.5px] leading-snug text-white/55">{text}</p>
    </div>
  )
}
