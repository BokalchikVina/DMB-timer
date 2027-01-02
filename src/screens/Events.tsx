import { HugeiconsIcon } from '@hugeicons/react'
import {
  Add01Icon,
  ArrowRight01Icon,
  Calendar03Icon,
  Cancel01Icon,
  CheckmarkCircle01Icon,
  Note01Icon,
} from '@hugeicons/core-free-icons'
import { useCallback, useMemo, useRef, useState } from 'react'

import { GlassButton } from '@/components/liquid-glass'
import { GlassDateReel } from '@/components/liquid-glass/glass-date-reel'
import { GlassInput } from '@/components/liquid-glass/glass-input'
import { toast } from '@/components/liquid-glass/glass-toast'
import { Chip, Empty, SectionTitle } from '@/components/bits'
import { useNow, useStore } from '@/lib/store'
import { useSwipe } from '@/lib/useSwipe'
import { DAY, daysWord, demobDate, fmtDate, milestones, parseISO, toISO, type Milestone } from '@/lib/dmb'

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const MONTH_NAMES = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
]

type DayMark = { label: string; kind: 'milestone' | 'event' }

// Листание месяцев свайпом: страница с текущим месяцем уезжает за край, а
// следующий (или предыдущий) въезжает навстречу — плавно, на transform.
const CAL_MS = 240

function restCal(el: HTMLElement) {
  el.style.transition = ''
  el.style.transform = ''
  el.style.opacity = ''
  el.style.willChange = ''
}

export function Events() {
  const { soldier, state, addEvent, removeEvent } = useStore()
  const now = useNow(30_000)
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(() => toISO(new Date()))
  const [month, setMonth] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const [picked, setPicked] = useState<string | null>(null)

  const marks = useMemo(() => (soldier ? milestones(soldier) : []), [soldier])
  const today = toISO(new Date())

  const custom = useMemo(
    () => [...state.events].sort((a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime()),
    [state.events],
  )

  const marksByDay = useMemo(() => {
    const map = new Map<string, DayMark[]>()
    for (const m of marks) {
      const k = toISO(m.date)
      map.set(k, [...(map.get(k) ?? []), { label: m.title, kind: 'milestone' }])
    }
    for (const e of state.events) {
      map.set(e.date, [...(map.get(e.date) ?? []), { label: e.title, kind: 'event' }])
    }
    return map
  }, [marks, state.events])

  // ── Свайп по календарю: влево — следующий месяц, вправо — предыдущий ──────
  const calRef = useRef<HTMLDivElement | null>(null)
  const calAnim = useRef(false)
  const [calDrag, setCalDrag] = useState(false)

  const setCal = useSwipe<HTMLDivElement>({
    stopPropagation: true,
    onStart: () => {
      const el = calRef.current
      if (!el || calAnim.current) return
      el.style.transition = 'none'
      el.style.willChange = 'transform'
      setCalDrag(true)
    },
    onMove: (dx) => {
      const el = calRef.current
      if (!el || calAnim.current) return
      el.style.transform = `translate3d(${dx * 0.85}px,0,0)`
    },
    onEnd: (dx, _dy, vx) => {
      const el = calRef.current
      setCalDrag(false)
      if (!el) return
      const w = el.offsetWidth || window.innerWidth || 360
      const commit = (Math.abs(dx) > w * 0.2 || Math.abs(vx) > 0.4) && Math.abs(dx) > 36
      calAnim.current = true

      if (!commit) {
        el.style.transition = `transform ${CAL_MS}ms var(--ease-spring)`
        el.style.transform = 'translate3d(0,0,0)'
        window.setTimeout(() => {
          restCal(el)
          calAnim.current = false
        }, CAL_MS + 20)
        return
      }

      // Уезжаем за край, меняем месяц и въезжаем уже новым — как перелистывание.
      const toNext = dx < 0
      el.style.transition = `transform ${CAL_MS}ms var(--ease-in-out), opacity ${CAL_MS}ms var(--ease-out)`
      el.style.transform = `translate3d(${toNext ? -w : w}px,0,0)`
      el.style.opacity = '0'
      window.setTimeout(() => {
        setMonth((m) => new Date(m.getFullYear(), m.getMonth() + (toNext ? 1 : -1), 1))
        el.style.transition = 'none'
        el.style.transform = `translate3d(${toNext ? w : -w}px,0,0)`
        requestAnimationFrame(() => {
          el.style.transition = `transform ${CAL_MS}ms var(--ease-out), opacity ${CAL_MS}ms var(--ease-out)`
          el.style.transform = 'translate3d(0,0,0)'
          el.style.opacity = '1'
          window.setTimeout(() => {
            restCal(el)
            calAnim.current = false
          }, CAL_MS + 20)
        })
      }, CAL_MS)
    },
  })

  const attachCal = useCallback(
    (n: HTMLDivElement | null) => {
      calRef.current = n
      setCal(n)
    },
    [setCal],
  )

  if (!soldier) return null

  const endISO = toISO(demobDate(soldier))
  const year = month.getFullYear()
  const mo = month.getMonth()
  const startPad = (new Date(year, mo, 1).getDay() + 6) % 7
  const daysInMonth = new Date(year, mo + 1, 0).getDate()
  const pickedMarks = picked ? (marksByDay.get(picked) ?? []) : []

  const submit = () => {
    const t = title.trim()
    if (!t) {
      toast.error('Нужно название', { description: 'Например: «посылка из дома»' })
      return
    }
    addEvent(t, date)
    setTitle('')
    setDate(today)
    setOpen(false)
    toast.success('Событие добавлено', { description: `${t} · ${fmtDate(parseISO(date))}` })
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Календарь службы */}
      <div className="rise">
        <SectionTitle
          action={
            <div className="flex items-center gap-1.5">
              <GlassButton
                size="sm"
                aria-label="Предыдущий месяц"
                icon={<HugeiconsIcon icon={ArrowRight01Icon} className="rotate-180" />}
                onClick={() => setMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
              />
              <GlassButton
                size="sm"
                aria-label="Следующий месяц"
                icon={<HugeiconsIcon icon={ArrowRight01Icon} />}
                onClick={() => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
              />
            </div>
          }
        >
          Календарь службы
        </SectionTitle>

        <div className="panel rounded-[26px] p-3">
          <div ref={attachCal} className={calDrag ? '[touch-action:pan-y] will-change-transform' : undefined}>
          <div className="mb-3 flex items-center justify-between px-1">
            <p className="font-display text-[15px] font-bold text-white">
              {MONTH_NAMES[mo]} {year}
            </p>
            <button
              type="button"
              className="text-[12px] font-semibold text-[var(--glow)]"
              onClick={() => {
                const d = new Date()
                setMonth(new Date(d.getFullYear(), d.getMonth(), 1))
                setPicked(today)
              }}
            >
              Сегодня
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-1 text-center text-[10px] font-bold uppercase tracking-wider text-white/35">
                {w}
              </div>
            ))}
            {Array.from({ length: startPad }).map((_, i) => (
              <div key={`pad${i}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1
              const iso = toISO(new Date(year, mo, day))
              const dayMarks = marksByDay.get(iso) ?? []
              const inService = iso >= soldier.start && iso <= endISO
              const isToday = iso === today
              const isEdge = iso === soldier.start || iso === endISO
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setPicked(iso)}
                  className={`relative grid aspect-square place-items-center rounded-xl text-[12.5px] font-semibold transition-colors ${
                    isToday
                      ? 'bg-[var(--glow)] text-black'
                      : picked === iso
                        ? 'bg-white/12 text-white'
                        : inService
                          ? 'bg-white/[0.05] text-white/85'
                          : 'text-white/35'
                  } ${isEdge && !isToday ? 'ring-1 ring-[var(--glow)]/50' : ''}`}
                >
                  {day}
                  {dayMarks.length > 0 && (
                    <span className="absolute bottom-0.5 flex gap-0.5">
                      {dayMarks.slice(0, 3).map((m, idx) => (
                        <span
                          key={idx}
                          className={`size-1 rounded-full ${m.kind === 'event' ? 'bg-white/80' : isToday ? 'bg-black/60' : 'bg-[var(--glow)]'}`}
                        />
                      ))}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
          </div>

          {picked && (
            <div className="mt-3 border-t border-white/8 pt-3">
              <p className="mb-2 px-1 text-[12px] font-semibold text-white/55">{fmtDate(parseISO(picked))}</p>
              {pickedMarks.length === 0 ? (
                <p className="px-1 text-[12px] text-white/40">
                  {picked >= soldier.start && picked <= endISO ? 'Обычный день службы' : 'Вне срока службы'}
                </p>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {pickedMarks.map((m, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-[12.5px] text-white/80">
                      <span className={`size-1.5 rounded-full ${m.kind === 'event' ? 'bg-white/70' : 'bg-[var(--glow)]'}`} />
                      {m.label}
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-3 flex items-center gap-2">
                <GlassButton
                  size="sm"
                  icon={<HugeiconsIcon icon={Add01Icon} />}
                  onClick={() => {
                    setDate(picked)
                    setOpen(true)
                  }}
                >
                  Событие в этот день
                </GlassButton>
                {picked !== today && (
                  <button
                    type="button"
                    className="text-[12px] font-semibold text-white/45"
                    onClick={() => setPicked(null)}
                  >
                    Сбросить
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="rise">
        <SectionTitle
          action={
            <GlassButton
              size="sm"
              icon={<HugeiconsIcon icon={open ? Cancel01Icon : Add01Icon} />}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? 'Отмена' : 'Добавить'}
            </GlassButton>
          }
        >
          Мой календарь
        </SectionTitle>

        {open && (
          <div className="panel flex flex-col gap-4 rounded-[28px] p-4">
            <div>
              <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-white/45">Название</p>
              <GlassInput
                size="lg"
                className="w-full"
                placeholder="Посылка из дома"
                value={title}
                onValueChange={(v) => setTitle(v)}
                end={<HugeiconsIcon icon={Note01Icon} />}
              />
            </div>
            <div>
              <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-white/45">Дата</p>
              <div className="flex justify-center py-3">
                <GlassDateReel
                  mode="date"
                  locale="ru-RU"
                  aria-label="Дата события"
                  value={date}
                  onValueChange={(v) => v && setDate(v)}
                  min="2000-01-01"
                  max="2035-12-31"
                />
              </div>
              <p className="text-center text-[12px] text-white/45">Выбрано: {fmtDate(parseISO(date))}</p>
            </div>
            <GlassButton
              material="tinted"
              className="w-full bg-[var(--accent)] text-black"
              size="lg"
              icon={<HugeiconsIcon icon={CheckmarkCircle01Icon} />}
              onClick={submit}
            >
              Сохранить событие
            </GlassButton>
          </div>
        )}
      </div>

      {/* Мои события */}
      <div className="rise" style={{ '--d': '0.06s' } as never}>
        <SectionTitle>Свои даты</SectionTitle>
        {custom.length === 0 ? (
          <Empty
            icon={<HugeiconsIcon icon={Calendar03Icon} size={22} />}
            title="Пока пусто"
            text="Добавь важные даты: присяга, встреча с родными, конец службы."
          />
        ) : (
          <div className="flex flex-col gap-2">
            {custom.map((e) => {
              const d = parseISO(e.date)
              const diff = Math.round((d.getTime() - parseISO(today).getTime()) / DAY)
              return (
                <div key={e.id} className="panel flex items-center gap-3 rounded-2xl px-3.5 py-3">
                  <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/6 text-[15px] font-bold text-white/80">
                    {d.getDate()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold text-white/90">{e.title}</p>
                    <p className="text-[12px] text-white/45">{fmtDate(d)}</p>
                  </div>
                  <Chip className={diff >= 0 ? 'border-white/12' : 'border-white/8 opacity-60'}>
                    {diff === 0 ? 'сегодня' : diff > 0 ? `через ${diff} ${daysWord(diff)}` : `${-diff} ${daysWord(-diff)} назад`}
                  </Chip>
                  <GlassButton
                    size="sm"
                    icon={<HugeiconsIcon icon={Cancel01Icon} />}
                    onClick={() => {
                      removeEvent(e.id)
                      toast('Событие удалено')
                    }}
                    aria-label="Удалить"
                  />
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Вехи службы */}
      <div className="rise" style={{ '--d': '0.12s' } as never}>
        <SectionTitle>Вехи службы</SectionTitle>
        <div className="panel overflow-hidden rounded-[28px] p-2">
          {marks.map((m, i) => (
            <Row key={m.id} m={m} now={now} last={i === marks.length - 1} />
          ))}
        </div>
      </div>

      <div className="h-2" />
    </div>
  )
}

function Row({ m, now, last }: { m: Milestone; now: number; last: boolean }) {
  const done = m.date.getTime() <= now
  const days = Math.ceil(Math.abs(m.date.getTime() - now) / DAY)
  return (
    <div className={`flex items-center gap-3 rounded-2xl px-3 py-3 ${!last ? 'mb-1' : ''}`}>
      <div className="flex flex-col items-center self-stretch">
        <div
          className={`grid size-9 shrink-0 place-items-center rounded-full text-[17px] ${
            done ? 'bg-[var(--glow)]/18' : 'bg-white/6'
          }`}
        >
          {m.emoji}
        </div>
        {!last && <div className="mt-1 w-px flex-1 bg-white/10" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className={`text-[14px] font-semibold ${done ? 'text-white/85' : 'text-white/70'}`}>{m.title}</p>
        <p className="text-[12px] text-white/45">
          {fmtDate(m.date)} · {m.day}-й день службы
        </p>
      </div>
      <Chip className={done ? 'border-[var(--glow)]/40 text-[var(--glow)]' : 'border-white/12'}>
        {done ? 'пройдено' : `через ${days} ${daysWord(days)}`}
      </Chip>
    </div>
  )
}

export default Events
