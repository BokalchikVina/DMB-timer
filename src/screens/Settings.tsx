import { HugeiconsIcon } from '@hugeicons/react'
import {
  ArrowDown01Icon,
  Calendar03Icon,
  Cancel01Icon,
  CheckmarkBadge01Icon,
  CloudDownloadIcon,
  Copy01Icon,
  Delete02Icon,
  Edit02Icon,
  Image01Icon,
  Link01Icon,
  Moon02Icon,
  Notification01Icon,
  PlusSignIcon,
  RefreshIcon,
  SendIcon,
  TelegramIcon,
  Tick02Icon,
  UserCircleIcon,
} from '@hugeicons/core-free-icons'
import { useEffect, useRef, useState } from 'react'

import { GlassButton } from '@/components/liquid-glass'
import { GlassDateReel } from '@/components/liquid-glass/glass-date-reel'
import { GlassInput } from '@/components/liquid-glass/glass-input'
import { Switch } from '@/components/liquid-glass/controls/Switch'
import { toast } from '@/components/liquid-glass/glass-toast'
import { AdBlock } from '@/components/AAds'
import { Chip, SectionTitle } from '@/components/bits'
import { fileToDataUrl } from '@/lib/image'
import { useStore } from '@/lib/store'
import { TERMS, BRANCHES, THEMES, daysWord, demobDate, fmtDate, parseISO, progress, toISO } from '@/lib/dmb'
import {
  normalizeTelegram,
  openTelegramProfile,
  shareToTelegram,
  telegramHandle,
} from '@/lib/telegram'
import {
  APP_VERSION,
  cachedUpdate,
  checkForUpdate,
  currentVersion,
  maybeAutoCheck,
  openExternal,
  type UpdateInfo,
} from '@/lib/updates'

export function Settings({ onBack }: { onBack: () => void }) {
  const { soldier, state, updateSoldier, addSoldier, removeSoldier, setActive, setTheme, setEvening, setBgPhoto, setTelegram, reset } =
    useStore()
  const [edit, setEdit] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [tgDraft, setTgDraft] = useState('')
  const avatarRef = useRef<HTMLInputElement | null>(null)
  const bgRef = useRef<HTMLInputElement | null>(null)

  // ── Обновления: версия, проверка и загрузка новой сборки ──────────────────
  const [ver, setVer] = useState(APP_VERSION)
  const [checking, setChecking] = useState(false)
  const [upd, setUpd] = useState<UpdateInfo | null>(() => cachedUpdate())

  useEffect(() => {
    void currentVersion().then(setVer)
    // Подтягиваем результат фоновой проверки, чтобы раздел открывался уже «в курсе».
    void maybeAutoCheck().then((u) => u && setUpd(u))
  }, [])

  const doCheck = async () => {
    setChecking(true)
    const info = await checkForUpdate()
    setChecking(false)
    if (!info) {
      toast.error('Не удалось проверить', { description: 'Проверь связь с интернетом и попробуй снова' })
      return
    }
    setUpd(info)
    if (info.hasUpdate) {
      toast.success(`Вышла версия ${info.latest}`, { description: 'Нажми «Скачать», чтобы обновиться' })
    } else {
      toast.success('У тебя последняя версия', { description: `v${info.current}` })
    }
  }

  const doDownload = () => {
    const url = upd?.apkUrl ?? upd?.pageUrl
    if (url) void openExternal(url)
  }

  if (!soldier) return null

  const pickAvatar = async (files: FileList | null) => {
    const file = files?.[0]
    if (!file) return
    try {
      const url = await fileToDataUrl(file, 512, 0.82)
      updateSoldier(soldier.id, { avatar: url })
      toast.success('Фото бойца обновлено')
    } catch {
      toast.error('Не получилось загрузить фото')
    }
  }

  const pickBg = async (files: FileList | null) => {
    const file = files?.[0]
    if (!file) return
    try {
      const url = await fileToDataUrl(file, 1600, 0.8)
      setBgPhoto(url)
      toast.success('Фон обновлён', { description: 'Своя картинка вместо градиента' })
    } catch {
      toast.error('Не получилось загрузить фон')
    }
  }

  // ── Telegram: привязка аккаунта и обмен прогрессом ────────────────────────
  const linkTelegram = () => {
    const nick = normalizeTelegram(tgDraft)
    if (!nick) {
      toast.error('Неверный ник', { description: 'Формат: @username, 5–32 символа (латиница, цифры, _)' })
      return
    }
    setTelegram(nick)
    setTgDraft('')
    toast.success('Telegram привязан', { description: telegramHandle(nick) })
  }

  const unlinkTelegram = () => {
    setTelegram(null)
    toast('Telegram отвязан')
  }

  const shareProgress = () => {
    const p = progress(soldier)
    const text = `Я служу: до дембеля ${p.daysLeft} ${daysWord(p.daysLeft)}. Дембель — ${fmtDate(demobDate(soldier))}.`
    void shareToTelegram(text)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="rise flex items-center gap-3">
        <GlassButton size="md" icon={<HugeiconsIcon icon={ArrowDown01Icon} />} onClick={onBack} aria-label="Назад">
          Назад
        </GlassButton>
        <h1 className="font-display text-[20px] font-bold text-white">Настройки</h1>
      </div>

      {/* Текущий боец */}
      <div className="rise panel rounded-[28px] p-4" style={{ '--d': '0.05s' } as never}>
        <div className="flex items-center gap-3">
          <div className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-[var(--wave-1)]/30 to-[var(--wave-3)]/25 text-[var(--glow)]">
            <HugeiconsIcon icon={UserCircleIcon} size={24} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-[16px] font-bold text-white">{soldier.name}</p>
            <p className="text-[12px] text-white/50">
              {soldier.branch} · {soldier.termDays} дн.
            </p>
          </div>
          <GlassButton
            size="sm"
            icon={<HugeiconsIcon icon={edit ? Cancel01Icon : Edit02Icon} />}
            onClick={() => setEdit((v) => !v)}
          >
            {edit ? 'Отмена' : 'Изменить'}
          </GlassButton>
        </div>

        {edit && (
          <div className="mt-4 flex flex-col gap-4 border-t border-white/8 pt-4">
            <div>
              <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-white/45">Имя</p>
              <GlassInput
                size="lg"
                className="w-full"
                value={soldier.name}
                onValueChange={(v) => updateSoldier(soldier.id, { name: v })}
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
                    onClick={() => updateSoldier(soldier.id, { branch: b })}
                    className={`rounded-full border px-3.5 py-2 text-[12.5px] font-semibold transition-colors ${
                      soldier.branch === b
                        ? 'border-[var(--glow)]/60 bg-[var(--glow)]/12 text-white'
                        : 'border-white/12 bg-white/[0.05] text-white/65'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-white/45">Срок службы</p>
              <div className="flex flex-wrap gap-2">
                {TERMS.filter((t) => t.id !== 'custom').map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => updateSoldier(soldier.id, { termDays: t.days })}
                    className={`rounded-full border px-3.5 py-2 text-[12.5px] font-semibold transition-colors ${
                      soldier.termDays === t.days
                        ? 'border-[var(--glow)]/60 bg-[var(--glow)]/12 text-white'
                        : 'border-white/12 bg-white/[0.05] text-white/65'
                    }`}
                  >
                    {t.days} дн.
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-white/45">Дата призыва</p>
              <div className="flex justify-center py-2">
                <GlassDateReel
                  mode="date"
                  locale="ru-RU"
                  aria-label="Дата призыва"
                  value={soldier.start}
                  onValueChange={(v) => v && updateSoldier(soldier.id, { start: v })}
                  min="2000-01-01"
                  max="2035-12-31"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Свои фото */}
      <div className="rise" style={{ '--d': '0.08s' } as never}>
        <SectionTitle>Свои фото</SectionTitle>
        <div className="panel flex flex-col gap-4 rounded-[28px] p-4">
          <input
            ref={avatarRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              void pickAvatar(e.target.files)
              e.target.value = ''
            }}
          />
          <input
            ref={bgRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              void pickBg(e.target.files)
              e.target.value = ''
            }}
          />

          <div className="flex items-center gap-3">
            <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-white/6 text-[var(--glow)] ring-1 ring-white/15">
              {soldier.avatar ? (
                <img src={soldier.avatar} alt="" className="size-full object-cover" />
              ) : (
                <HugeiconsIcon icon={UserCircleIcon} size={26} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-semibold text-white/90">Фото бойца</p>
              <p className="text-[11.5px] text-white/45">Круглый аватар в шапке обзора</p>
            </div>
            <GlassButton size="sm" icon={<HugeiconsIcon icon={Image01Icon} />} onClick={() => avatarRef.current?.click()}>
              {soldier.avatar ? 'Заменить' : 'Загрузить'}
            </GlassButton>
            {soldier.avatar && (
              <GlassButton
                size="sm"
                icon={<HugeiconsIcon icon={Delete02Icon} />}
                aria-label="Убрать фото"
                onClick={() => updateSoldier(soldier.id, { avatar: null })}
              />
            )}
          </div>

          <div className="border-t border-white/8 pt-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-16 shrink-0 overflow-hidden rounded-xl bg-white/6 ring-1 ring-white/15">
                {state.bgPhoto ? (
                  <img src={state.bgPhoto} alt="" className="size-full object-cover" />
                ) : (
                  <div className="grid size-full place-items-center text-white/35">
                    <HugeiconsIcon icon={Image01Icon} size={18} />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-semibold text-white/90">Фон приложения</p>
                <p className="text-[11.5px] text-white/45">Своя картинка вместо градиента</p>
              </div>
              <GlassButton size="sm" icon={<HugeiconsIcon icon={Image01Icon} />} onClick={() => bgRef.current?.click()}>
                {state.bgPhoto ? 'Заменить' : 'Загрузить'}
              </GlassButton>
              {state.bgPhoto && (
                <GlassButton
                  size="sm"
                  icon={<HugeiconsIcon icon={Delete02Icon} />}
                  aria-label="Убрать фон"
                  onClick={() => setBgPhoto(null)}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Telegram — привязка аккаунта */}
      <div className="rise" style={{ '--d': '0.085s' } as never}>
        <SectionTitle
          action={
            state.telegram ? (
              <Chip className="border-[var(--glow)]/40 text-[var(--glow)]">
                <HugeiconsIcon icon={CheckmarkBadge01Icon} size={13} />
                привязан
              </Chip>
            ) : undefined
          }
        >
          Telegram
        </SectionTitle>
        <div className="panel flex flex-col gap-4 rounded-[28px] p-4">
          <div className="flex items-center gap-3">
            <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#2AABEE]/35 to-[#229ED9]/20 text-[#8fd6ff]">
              <HugeiconsIcon icon={TelegramIcon} size={24} />
            </div>
            <div className="min-w-0 flex-1">
              {state.telegram ? (
                <>
                  <p className="truncate text-[14px] font-semibold text-white/90">{telegramHandle(state.telegram)}</p>
                  <p className="text-[11.5px] text-white/45">Аккаунт привязан к приложению</p>
                </>
              ) : (
                <>
                  <p className="text-[13.5px] font-semibold text-white/90">Привязать Telegram</p>
                  <p className="text-[11.5px] text-white/45">Укажи @username — и делись прогрессом в один тап</p>
                </>
              )}
            </div>
          </div>

          {state.telegram ? (
            <div className="flex gap-2.5">
              <GlassButton
                size="lg"
                className="flex-1"
                icon={<HugeiconsIcon icon={TelegramIcon} />}
                onClick={() => void openTelegramProfile(state.telegram!)}
              >
                Мой профиль
              </GlassButton>
              <GlassButton size="lg" className="flex-1" icon={<HugeiconsIcon icon={Delete02Icon} />} onClick={unlinkTelegram}>
                Отвязать
              </GlassButton>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              <GlassInput
                size="lg"
                className="w-full"
                placeholder="@username"
                value={tgDraft}
                onValueChange={setTgDraft}
                start={<HugeiconsIcon icon={Link01Icon} />}
              />
              <GlassButton
                material="tinted"
                size="lg"
                className="w-full bg-[var(--accent)] text-black"
                icon={<HugeiconsIcon icon={CheckmarkBadge01Icon} />}
                onClick={linkTelegram}
                disabled={!tgDraft.trim()}
              >
                Привязать аккаунт
              </GlassButton>
            </div>
          )}

          <div className="border-t border-white/8 pt-4">
            <GlassButton size="lg" className="w-full" icon={<HugeiconsIcon icon={SendIcon} />} onClick={shareProgress}>
              Поделиться прогрессом в Telegram
            </GlassButton>
          </div>
        </div>
      </div>

      {/* Темы оформления — все бесплатные */}
      <div className="rise" style={{ '--d': '0.09s' } as never}>
        <SectionTitle>Тема оформления</SectionTitle>
        <div className="panel grid grid-cols-2 gap-2 rounded-[28px] p-3">
          {THEMES.map((t) => {
            const active = state.themeId === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                className={`relative flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition-colors ${
                  active ? 'border-[var(--glow)]/60 bg-[var(--glow)]/10' : 'border-white/10 bg-white/[0.04]'
                }`}
              >
                <span
                  className="size-8 shrink-0 rounded-full ring-1 ring-white/20"
                  style={{ background: `linear-gradient(135deg, ${t.swatch[0]}, ${t.swatch[1]})` }}
                />
                <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold text-white/85">{t.name}</span>
                {active && <HugeiconsIcon icon={Tick02Icon} size={15} className="shrink-0 text-[var(--glow)]" />}
              </button>
            )
          })}
        </div>
      </div>

      {/* Уведомления */}
      <div className="rise" style={{ '--d': '0.1s' } as never}>
        <SectionTitle>Вечерняя сводка</SectionTitle>
        <div className="panel flex flex-col gap-4 rounded-[28px] p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <HugeiconsIcon icon={Notification01Icon} size={18} className="text-[var(--glow)]" />
              <div>
                <p className="text-[13.5px] font-semibold text-white/90">Напоминание вечером</p>
                <p className="text-[11.5px] text-white/45">Сколько дней осталось — каждый день</p>
              </div>
            </div>
            <Switch
              checked={state.eveningSummary}
              onChange={(v) => setEvening(v)}
              label=""
              size="md"
              color="#22d3ee"
            />
          </div>

          {state.eveningSummary && (
            <div className="border-t border-white/8 pt-4">
              <p className="mb-2 flex items-center gap-2 px-1 text-[11px] font-bold uppercase tracking-wider text-white/45">
                <HugeiconsIcon icon={Moon02Icon} size={13} />
                Время сводки
              </p>
              <div className="flex justify-center py-2">
                <GlassDateReel
                  mode="time"
                  locale="ru-RU"
                  hourCycle={24}
                  minuteStep={15}
                  aria-label="Время сводки"
                  value={state.eveningTime}
                  onValueChange={(v) => v && setEvening(true, v)}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Реклама — мягко интегрирована в интерфейс */}
      <div className="rise" style={{ '--d': '0.12s' } as never}>
        <SectionTitle>Реклама</SectionTitle>
        <AdBlock />
      </div>

      {/* Обновления приложения */}
      <div className="rise" style={{ '--d': '0.13s' } as never}>
        <SectionTitle
          action={
            upd?.hasUpdate ? (
              <Chip className="border-[var(--glow)]/40 text-[var(--glow)]">доступно v{upd.latest}</Chip>
            ) : undefined
          }
        >
          Обновления
        </SectionTitle>
        <div className="panel flex flex-col gap-3 rounded-[28px] p-4">
          <div className="flex items-center gap-3">
            <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[var(--wave-1)]/30 to-[var(--wave-3)]/25 text-[var(--glow)]">
              <HugeiconsIcon icon={RefreshIcon} size={24} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-semibold text-white/90">
                Текущая версия · v{ver}
              </p>
              <p className="text-[11.5px] text-white/45">
                {upd?.hasUpdate
                  ? `Доступна новая версия v${upd.latest}`
                  : 'Приложение само проверяет новые версии раз в сутки'}
              </p>
            </div>
          </div>

          <div className="flex gap-2.5">
            <GlassButton
              size="lg"
              className="flex-1"
              icon={<HugeiconsIcon icon={RefreshIcon} />}
              onClick={() => void doCheck()}
            >
              {checking ? 'Проверяем…' : 'Проверить обновления'}
            </GlassButton>
            {upd?.hasUpdate && (
              <GlassButton
                material="tinted"
                size="lg"
                className="flex-1 bg-[var(--glow)]/20"
                icon={<HugeiconsIcon icon={CloudDownloadIcon} />}
                onClick={doDownload}
              >
                Скачать v{upd.latest}
              </GlassButton>
            )}
          </div>
        </div>
      </div>

      {/* Мои бойцы */}
      <div className="rise" style={{ '--d': '0.15s' } as never}>
        <SectionTitle
          action={
            <GlassButton
              size="sm"
              icon={<HugeiconsIcon icon={PlusSignIcon} />}
              onClick={() => {
                const s = addSoldier({ name: 'Новый боец', start: toISO(new Date()), termDays: 365, branch: 'Сухопутные' })
                setActive(s.id)
                toast.success('Боец добавлен', { description: 'Измени имя и дату призыва' })
              }}
            >
              Добавить
            </GlassButton>
          }
        >
          Мои бойцы
        </SectionTitle>
        <div className="flex flex-col gap-2">
          {state.soldiers.map((s) => {
            const active = s.id === soldier.id
            return (
              <div key={s.id} className="panel flex items-center gap-3 rounded-2xl px-3.5 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-[14px] font-semibold text-white/90">{s.name}</p>
                    {active && <Chip className="border-[var(--glow)]/40 text-[var(--glow)]">активный</Chip>}
                  </div>
                  <p className="flex items-center gap-1.5 text-[12px] text-white/45">
                    <HugeiconsIcon icon={Calendar03Icon} size={12} />
                    {fmtDate(parseISO(s.start))} · {s.branch}
                  </p>
                </div>
                {!active && (
                  <GlassButton size="sm" icon={<HugeiconsIcon icon={Tick02Icon} />} onClick={() => setActive(s.id)}>
                    Выбрать
                  </GlassButton>
                )}
                {state.soldiers.length > 1 && (
                  <GlassButton
                    size="sm"
                    icon={<HugeiconsIcon icon={Delete02Icon} />}
                    aria-label="Удалить"
                    onClick={() => {
                      removeSoldier(s.id)
                      toast('Боец удалён')
                    }}
                  />
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Сброс */}
      <div className="rise" style={{ '--d': '0.2s' } as never}>
        {!resetOpen ? (
          <GlassButton className="w-full" size="lg" icon={<HugeiconsIcon icon={Delete02Icon} />} onClick={() => setResetOpen(true)}>
            Сбросить всё
          </GlassButton>
        ) : (
          <div className="panel flex flex-col gap-3 rounded-[26px] p-4">
            <p className="text-center text-[13px] text-white/70">
              Удалить все данные и начать заново? Это действие нельзя отменить.
            </p>
            <div className="flex gap-2.5">
              <GlassButton size="lg" className="flex-1" onClick={() => setResetOpen(false)}>
                Отмена
              </GlassButton>
              <GlassButton
                material="tinted"
                size="lg"
                className="flex-1 bg-red-500 text-white"
                onClick={() => {
                  reset()
                  setResetOpen(false)
                }}
              >
                Сбросить
              </GlassButton>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-center gap-2 py-2 text-[11px] text-white/30">
        ДМБ Таймер · v{ver} · всё бесплатно
      </div>

      <div className="h-2" />
    </div>
  )
}

export default Settings
