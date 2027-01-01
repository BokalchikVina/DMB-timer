import { HugeiconsIcon } from '@hugeicons/react'
import {
  ArrowRight01Icon,
  ArrowDown01Icon,
  Calendar03Icon,
  CheckmarkCircle01Icon,
  ShieldUserIcon,
  UserCircleIcon,
} from '@hugeicons/core-free-icons'
import { useMemo, useState } from 'react'

import { GlassButton } from '@/components/liquid-glass'
import { GlassDateReel } from '@/components/liquid-glass/glass-date-reel'
import { GlassInput } from '@/components/liquid-glass/glass-input'
import { toast } from '@/components/liquid-glass/glass-toast'
import { useStore } from '@/lib/store'
import { TERMS, BRANCHES, addDays, daysWord, fmtDate, toISO } from '@/lib/dmb'

export function Setup() {
  const { addSoldier } = useStore()
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [branch, setBranch] = useState(BRANCHES[0])
  const [start, setStart] = useState(() => toISO(new Date()))
  const [termId, setTermId] = useState(TERMS[0].id)
  const [customDays, setCustomDays] = useState('365')

  const termDays = useMemo(() => {
    if (termId === 'custom') return Math.max(1, Math.min(2000, parseInt(customDays || '0', 10) || 0))
    return TERMS.find((t) => t.id === termId)?.days ?? 365
  }, [termId, customDays])

  const demob = useMemo(() => addDays(start, termDays), [start, termDays])

  const finish = () => {
    addSoldier({ name: name.trim() || 'Боец', start, termDays, branch })
    toast.success('Таймер запущен!', { description: `Дембель — ${fmtDate(demob)}` })
  }

  return (
    <div className="flex min-h-[100dvh] flex-col px-4 pb-8">
      {/* Прогресс шагов */}
      <div className="safe-t flex items-center justify-center gap-1.5 pt-4">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              i === step ? 'w-7 bg-[var(--glow)]' : i < step ? 'w-3 bg-[var(--glow)]/60' : 'w-3 bg-white/15'
            }`}
          />
        ))}
      </div>

      <div className="flex flex-1 flex-col justify-center">
        {step === 0 && (
          <div className="rise flex flex-col items-center text-center">
            <div className="float-y grid size-24 place-items-center rounded-[32px] border border-white/12 bg-white/5 text-5xl backdrop-blur-xl">
              🎖️
            </div>
            <h1 className="mt-6 font-display text-[30px] leading-tight font-extrabold tracking-tight text-white">
              ДМБ<br />Таймер
            </h1>
            <p className="mt-3 max-w-[30ch] text-[14px] leading-snug text-white/55">
              Каждый день — ближе к дому. Считаем дни, часы и секунды до твоего дембеля.
            </p>
            <div className="mt-8 flex w-full flex-col gap-2.5">
              {[
                { icon: Calendar03Icon, t: 'Точный счёт до секунды' },
                { icon: ShieldUserIcon, t: 'Волновой прогресс службы' },
                { icon: CheckmarkCircle01Icon, t: 'Вехи, события и статистика' },
              ].map(({ icon: I, t }) => (
                <div key={t} className="panel flex items-center gap-3 rounded-2xl px-4 py-3 text-left">
                  <HugeiconsIcon icon={I} size={18} className="text-[var(--glow)]" />
                  <span className="text-[13.5px] text-white/80">{t}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="rise flex flex-col gap-5">
            <div className="text-center">
              <h2 className="font-display text-[23px] font-bold text-white">Кто служит?</h2>
              <p className="mt-1 text-[13px] text-white/50">Подпишем таймер твоим именем</p>
            </div>

            <div>
              <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-white/45">Имя</p>
              <GlassInput
                size="lg"
                className="w-full"
                placeholder="Как звать бойца"
                value={name}
                onValueChange={(v) => setName(v)}
                start={<HugeiconsIcon icon={UserCircleIcon} />}
              />
            </div>

            <div>
              <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-white/45">Род войск</p>
              <div className="flex flex-wrap gap-2">
                {BRANCHES.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBranch(b)}
                    className={`rounded-full border px-3.5 py-2 text-[12.5px] font-semibold transition-colors ${
                      branch === b
                        ? 'border-[var(--glow)]/60 bg-[var(--glow)]/12 text-white'
                        : 'border-white/12 bg-white/[0.05] text-white/65'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="rise flex flex-col gap-5">
            <div className="text-center">
              <h2 className="font-display text-[23px] font-bold text-white">Дата призыва</h2>
              <p className="mt-1 text-[13px] text-white/50">И срок службы</p>
            </div>

            <div className="panel rounded-[26px] px-3 py-4">
              <div className="flex justify-center">
                <GlassDateReel
                  mode="date"
                  locale="ru-RU"
                  aria-label="Дата призыва"
                  value={start}
                  onValueChange={(v) => v && setStart(v)}
                  min="2000-01-01"
                  max="2035-12-31"
                />
              </div>
            </div>

            <div>
              <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-white/45">Срок службы</p>
              <div className="flex flex-wrap gap-2">
                {TERMS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTermId(t.id)}
                    className={`rounded-full border px-3.5 py-2 text-[12.5px] font-semibold transition-colors ${
                      termId === t.id
                        ? 'border-[var(--glow)]/60 bg-[var(--glow)]/12 text-white'
                        : 'border-white/12 bg-white/[0.05] text-white/65'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              {termId === 'custom' && (
                <div className="mt-3">
                  <GlassInput
                    size="lg"
                    className="w-full"
                    inputMode="numeric"
                    placeholder="365"
                    value={customDays}
                    onValueChange={(v) => setCustomDays(v.replace(/\D/g, ''))}
                    end="дней"
                  />
                </div>
              )}
            </div>

            <div className="panel flex items-center justify-between rounded-[24px] px-4 py-3.5">
              <span className="text-[13px] text-white/55">Дембель</span>
              <span className="font-display text-[16px] font-bold text-[var(--glow)]">{fmtDate(demob)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Кнопки */}
      <div className="safe-b mt-6 flex items-center gap-2.5">
        {step > 0 && (
          <GlassButton size="lg" icon={<HugeiconsIcon icon={ArrowDown01Icon} />} onClick={() => setStep((s) => s - 1)}>
            Назад
          </GlassButton>
        )}
        {step < 2 ? (
          <GlassButton
            material="tinted"
            className="flex-1 bg-[var(--accent)] text-black"
            size="lg"
            icon={<HugeiconsIcon icon={ArrowRight01Icon} />}
            onClick={() => setStep((s) => s + 1)}
          >
            Дальше
          </GlassButton>
        ) : (
          <GlassButton
            material="tinted"
            className="flex-1 bg-[var(--accent)] text-black"
            size="lg"
            icon={<HugeiconsIcon icon={CheckmarkCircle01Icon} />}
            onClick={finish}
          >
            Запустить таймер
          </GlassButton>
        )}
      </div>
      <p className="mt-3 text-center text-[11px] text-white/30">
        {termDays} {daysWord(termDays)} службы · данные остаются на устройстве
      </p>
    </div>
  )
}

export default Setup
