import { HugeiconsIcon } from '@hugeicons/react'
import {
  ArrowRight01Icon,
  Calendar03Icon,
  ChartHistogramIcon,
  Clock01Icon,
  FireIcon,
  HourglassIcon,
  Medal01Icon,
  Rocket01Icon,
  Share08Icon,
  Target01Icon,
  Tick02Icon,
} from '@hugeicons/core-free-icons'
import { useMemo, type ReactNode } from 'react'

import { GlassButton, GlassCounter } from '@/components/liquid-glass'
import { WaveRing } from '@/components/WaveRing'
import { Chip, SectionTitle, StatCard } from '@/components/bits'
import { toast } from '@/components/liquid-glass/glass-toast'
import { useNow, useStore } from '@/lib/store'
import {
  DAY,
  daysWord,
  fmtDate,
  fmtShort,
  group,
  milestones,
  parseISO,
  progress,
  type Soldier,
} from '@/lib/dmb'

/** Один блок — плоская панель, мягко «поднимается» при входе. */
function Block({ d = 0, children, className = '' }: { d?: number; children: ReactNode; className?: string }) {
  return (
    <div className={`rise ${className}`} style={{ '--d': `${d}s` } as never}>
      {children}
    </div>
  )
}

const pad = (n: number) => String(Math.max(0, n)).padStart(2, '0')

export function Overview({ onOpenEvents }: { onOpenEvents: () => void }) {
  const { soldier, state, updateSoldier } = useStore()
  // Экран обновляем редко: проценты и вехи меняются не каждую секунду.
  const now = useNow(30_000)
  if (!soldier) return null

  const p = progress(soldier, now)
  const marks = milestones(soldier)

  const next = marks.find((m) => m.date.getTime() > now)
  const prev = [...marks].reverse().find((m) => m.date.getTime() <= now)

  const nextInfo = useMemo(() => {
    if (!next) return null
    const toGo = Math.ceil((next.date.getTime() - now) / DAY)
    const spanStart = prev ? prev.date.getTime() : parseISO(soldier.start).getTime()
    const span = Math.max(1, next.date.getTime() - spanStart)
    const ratio = Math.min(1, Math.max(0, (now - spanStart) / span))
    return { toGo, ratio }
  }, [next, prev, now, soldier.start])

  const demob = new Date(p.endMs)

  const share = async () => {
    const text = soldier ? `Я служу: до дембеля осталось ${p.daysLeft} ${daysWord(p.daysLeft)}. Дембель — ${fmtDate(demob)}.` : ''
    try {
      if (navigator.share) await navigator.share({ title: 'ДМБ Таймер', text })
      else {
        await navigator.clipboard.writeText(text)
        toast.success('Скопировано', { description: 'Текст можно вставить в чат' })
      }
    } catch {
      /* пользователь отменил */
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* ── Герой: сколько осталось ───────────────────────────────────────── */}
      <Block>
        <div className="panel relative overflow-hidden rounded-[30px] px-5 pt-5 pb-5">
          {soldier.avatar && (
            <img
              src={soldier.avatar}
              alt=""
              aria-hidden
              className="absolute inset-0 size-full object-cover opacity-25"
            />
          )}
          <div className="relative">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/45">До дембеля</span>
              <div className="flex items-center gap-2">
                {soldier.avatar && (
                  <img
                    src={soldier.avatar}
                    alt=""
                    className="size-7 rounded-full object-cover ring-1 ring-white/25"
                  />
                )}
                <Chip className="border-white/15">
                  <HugeiconsIcon icon={Target01Icon} size={13} />
                  {soldier.branch}
                </Chip>
              </div>
            </div>

            <div className="mt-2 flex items-end gap-3">
              <div className="font-display text-[74px] leading-[0.9] font-extrabold tracking-tight text-white [text-shadow:0_6px_32px_rgba(0,0,0,0.5)]">
                <GlassCounter value={p.daysLeft} />
              </div>
              <span className="mb-2 font-display text-[15px] font-bold text-white/60">{daysWord(p.daysLeft)}</span>
            </div>

            {/* Тикающий остаток живёт в своём компоненте — тикает раз в секунду,
                не дёргая весь экран. */}
            <LiveClock soldier={soldier} />

            <div className="mt-4 flex items-center justify-between text-[12px] font-semibold text-white/55">
              <span>Дембель: {fmtShort(demob)}</span>
              <span>{p.done ? 'Поздравляем!' : p.notStarted ? 'Ещё не началось' : 'Служба идёт'}</span>
            </div>
          </div>
        </div>
      </Block>

      {/* ── Круглый волнистый прогресс ────────────────────────────────────── */}
      <Block d={0.06}>
        <div className="panel flex flex-col items-center rounded-[30px] px-5 py-6">
          <WaveRing percent={p.percent} id="overview-ring" />
          <div className="mt-5 flex w-full items-center justify-between gap-2 text-center">
            <div className="flex-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/40">Призыв</p>
              <p className="mt-0.5 text-[12.5px] font-semibold text-white/80">{fmtShort(new Date(p.startMs))}</p>
            </div>
            <HugeiconsIcon icon={ArrowRight01Icon} size={16} className="shrink-0 text-white/30" />
            <div className="flex-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/40">Дембель</p>
              <p className="mt-0.5 text-[12.5px] font-semibold text-white/80">{fmtShort(demob)}</p>
            </div>
          </div>
        </div>
      </Block>

      {/* ── Следующая веха ────────────────────────────────────────────────── */}
      {next && nextInfo && (
        <Block d={0.1}>
          <div className="panel rounded-[26px] p-4">
            <div className="flex items-center gap-3">
              <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[var(--wave-1)]/30 to-[var(--wave-3)]/25 text-2xl">
                {next.emoji}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-white/45">Следующая веха</p>
                <p className="truncate font-display text-[16px] font-bold text-white">{next.title}</p>
                <p className="text-[12px] text-white/50">
                  {fmtDate(next.date)} · через {nextInfo.toGo} {daysWord(nextInfo.toGo)}
                </p>
              </div>
              <GlassButton size="sm" icon={<HugeiconsIcon icon={ArrowRight01Icon} />} onClick={onOpenEvents}>
                Все
              </GlassButton>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full transition-[width] duration-700 ease-out"
                style={{
                  width: `${Math.max(4, nextInfo.ratio * 100)}%`,
                  background: 'linear-gradient(90deg, var(--wave-1), var(--wave-4))',
                }}
              />
            </div>
          </div>
        </Block>
      )}

      {/* ── Вехи службы ───────────────────────────────────────────────────── */}
      <Block d={0.14}>
        <SectionTitle
          action={
            <GlassButton size="sm" icon={<HugeiconsIcon icon={Tick02Icon} />} onClick={onOpenEvents}>
              Календарь
            </GlassButton>
          }
        >
          Вехи службы
        </SectionTitle>
        <div className="-mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1">
          {marks.map((m) => {
            const done = m.date.getTime() <= now
            const isNext = next?.id === m.id
            return (
              <div
                key={m.id}
                className={`w-[132px] shrink-0 snap-start rounded-3xl border p-3 text-left transition-colors ${
                  isNext
                    ? 'border-[var(--glow)]/45 bg-[var(--glow)]/10'
                    : done
                      ? 'border-white/8 bg-white/[0.05]'
                      : 'border-white/8 bg-black/20'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[22px] leading-none">{m.emoji}</span>
                  {done && <HugeiconsIcon icon={Tick02Icon} size={15} className="text-[var(--glow)]" />}
                </div>
                <p className="mt-2 text-[13px] font-bold leading-tight text-white/90">{m.title}</p>
                <p className="mt-0.5 text-[11px] text-white/45">{fmtShort(m.date)}</p>
              </div>
            )
          })}
        </div>
      </Block>

      {/* ── Служба в цифрах (каждый показатель — один раз) ───────────────── */}
      <Block d={0.18}>
        <SectionTitle>Служба в цифрах</SectionTitle>
        <div className="flex gap-2.5">
          <StatCard label="Пройдено" value={String(p.daysPassed)} sub={daysWord(p.daysPassed)} accent />
          <StatCard label="Недель позади" value={String(p.weeksPassed)} />
          <StatCard label="Месяцев" value={String(p.monthsPassed)} sub="позади" />
        </div>
        <div className="mt-2.5 flex gap-2.5">
          <StatCard label="Осталось недель" value={String(p.weeksLeft)} />
          <StatCard label="Часов службы" value={group(Math.floor(p.elapsedMs / 3_600_000))} />
        </div>
      </Block>

      {/* ── Рубежи службы ─────────────────────────────────────────────────── */}
      <Block d={0.22}>
        <div className="panel rounded-[26px] p-4">
          <div className="mb-3 flex items-center gap-2">
            <HugeiconsIcon icon={Target01Icon} size={16} className="text-[var(--glow)]" />
            <p className="text-[13px] font-bold text-white/85">Рубежи службы</p>
          </div>
          <div className="flex flex-col gap-2.5">
            {[0.25, 0.5, 0.75, 1].map((q, i) => {
              const done = p.percent >= q
              const at = Math.round(soldier.termDays * q)
              return (
                <div key={q} className="flex items-center gap-3">
                  <span className="w-[74px] shrink-0 text-[12px] font-semibold text-white/55">
                    {['Четверть', 'Половина', 'Три четверти', 'Дембель'][i]}
                  </span>
                  <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-white/8">
                    <div
                      className="h-full rounded-full transition-[width] duration-700 ease-out"
                      style={{
                        width: `${Math.min(100, (p.percent / q) * 100)}%`,
                        background: 'linear-gradient(90deg, var(--wave-1), var(--wave-4))',
                      }}
                    />
                  </div>
                  <div className="w-[74px] shrink-0 text-right">
                    {done ? (
                      <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[var(--glow)]">
                        <HugeiconsIcon icon={Tick02Icon} size={13} />
                        {at} дн.
                      </span>
                    ) : (
                      <span className="text-[12px] text-white/45">{at}-й день</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </Block>

      {/* ── Разное (только то, что не повторяется выше) ───────────────────── */}
      <Block d={0.26}>
        <div className="flex flex-col gap-2">
          <InfoRow
            icon={<HugeiconsIcon icon={HourglassIcon} />}
            label="Всего службы"
            value={`${soldier.termDays} ${daysWord(soldier.termDays)}`}
          />
          <InfoRow icon={<HugeiconsIcon icon={Rocket01Icon} />} label="Запусков приложения" value={group(state.launches)} />
        </div>
      </Block>

      {/* ── Быстрые действия ──────────────────────────────────────────────── */}
      <Block d={0.3}>
        <div className="flex items-center gap-2.5">
          <GlassButton
            material="tinted"
            className="flex-1 bg-[var(--accent)] text-black"
            size="lg"
            icon={<HugeiconsIcon icon={Share08Icon} />}
            onClick={share}
          >
            Поделиться
          </GlassButton>
          <GlassButton
            size="lg"
            className="flex-1"
            icon={<HugeiconsIcon icon={Medal01Icon} />}
            onClick={() => {
              const name = soldier.name.trim() || 'Боец'
              updateSoldier(soldier.id, { name })
              toast.success('Рота, подъём!', { description: `${name}, держись — дома ждут.` })
            }}
          >
            Поддержка
          </GlassButton>
        </div>
      </Block>

      {/* ── Мотивация дня ─────────────────────────────────────────────────── */}
      <Block d={0.34}>
        <Motivation soldier={soldier} now={now} />
      </Block>

      <div className="h-2" />
    </div>
  )
}

const QUOTES = [
  'День службы — год жизни. Но дембель неотвратим.',
  'Служить не страшно. Страшно не дождаться дембеля.',
  'Каждый день приближает тебя к вокзалу.',
  'Солдат спит — служба идёт. А таймер тикает.',
  'Терпи, казак, дембель будет!',
  'Полгода — это как один день. Длинный. Но всего один.',
]

function Motivation({ soldier, now }: { soldier: Soldier; now: number }) {
  const p = progress(soldier, now)
  const q = QUOTES[Math.floor(p.daysPassed / 7) % QUOTES.length]
  const fire = p.percent > 0.75
  return (
    <div className="panel flex items-start gap-3 rounded-[26px] p-4">
      <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white/6 text-[var(--glow)]">
        <HugeiconsIcon icon={fire ? FireIcon : Medal01Icon} size={20} />
      </div>
      <div className="min-w-0">
        <p className="text-[10.5px] font-bold uppercase tracking-wider text-white/40">
          {fire ? 'Финишная прямая' : 'Настрой дня'}
        </p>
        <p className="mt-0.5 text-[13.5px] leading-snug text-white/85">{q}</p>
      </div>
    </div>
  )
}

/** Часы · минуты · секунды до дембеля. Тикает сама — раз в секунду, в изоляции. */
function LiveClock({ soldier }: { soldier: Soldier }) {
  const now = useNow(1000)
  const p = progress(soldier, now)
  const cells = [
    { v: p.hoursLeft, l: 'часов' },
    { v: p.minutesLeft, l: 'минут' },
    { v: p.secondsLeft, l: 'секунд' },
  ]
  return (
    <div className="mt-4 grid grid-cols-3 gap-2">
      {cells.map((c) => (
        <div key={c.l} className="rounded-2xl border border-white/8 bg-black/25 py-2 text-center">
          <div className="font-display text-[22px] leading-none font-bold tabular-nums text-white/95">
            {pad(c.v)}
          </div>
          <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-white/40">{c.l}</div>
        </div>
      ))}
    </div>
  )
}

function InfoRow({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="panel flex items-center gap-3 rounded-2xl px-3.5 py-3">
      <span className="grid size-9 place-items-center rounded-xl bg-white/6 text-[var(--glow)] [&_svg]:size-4">{icon}</span>
      <span className="flex-1 text-[13px] text-white/60">{label}</span>
      <span className="text-[13px] font-semibold text-white/90">{value}</span>
    </div>
  )
}

export default Overview
