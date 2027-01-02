import { HugeiconsIcon } from '@hugeicons/react'
import {
  BubbleChatIcon,
  Calendar03Icon,
  Home01Icon,
  Image01Icon,
  Settings01Icon,
} from '@hugeicons/core-free-icons'
import { useEffect, useRef, useState, lazy, Suspense } from 'react'

import { AAds } from '@/components/AAds'
import { Aurora } from '@/components/Aurora'
import { GlassButton, GlassTabs, setGlassEnabled, type GlassTabOption } from '@/components/liquid-glass'
import { GlassToaster, toast } from '@/components/liquid-glass/glass-toast'
import { StoreProvider, useStore } from '@/lib/store'
import { daysWord, progress } from '@/lib/dmb'
import { maybeAutoCheck, rustoreCheck, rustoreStartUpdate } from '@/lib/updates'
import { YANDEX_BANNER_ID } from '@/lib/ads'
import { YandexAds, isAndroidNative } from '@/lib/native'
import Overview from '@/screens/Overview'
import Events from '@/screens/Events'
import Settings from '@/screens/Settings'
import Setup from '@/screens/Setup'

// Тяжёлый WebGL-движок «жидкого стекла» отключаем: интерфейс становится
// плоским и лёгким, как в Telegram, и не дёргается на слабых телефонах.
// Все контролы при этом остаются — они переключаются на лёгкий CSS-вид.
setGlassEnabled(false)

// Чат тянет MQTT-клиент — грузим его отдельным чанком, только когда откроют.
const Chat = lazy(() => import('@/screens/Chat'))
const Album = lazy(() => import('@/screens/Album'))

function ScreenFallback() {
  return (
    <div className="flex flex-col gap-3 pt-2" aria-hidden>
      <div className="panel h-24 animate-pulse rounded-[26px]" />
      <div className="panel h-40 animate-pulse rounded-[26px]" />
    </div>
  )
}

type Tab = 'home' | 'events' | 'chat' | 'album'
type Overlay = 'settings' | null

const TABS: GlassTabOption<Tab>[] = [
  { value: 'home', label: 'Обзор', icon: <HugeiconsIcon icon={Home01Icon} /> },
  { value: 'events', label: 'Календарь', icon: <HugeiconsIcon icon={Calendar03Icon} /> },
  { value: 'chat', label: 'Чат', icon: <HugeiconsIcon icon={BubbleChatIcon} /> },
  { value: 'album', label: 'Фото', icon: <HugeiconsIcon icon={Image01Icon} /> },
]

function Shell() {
  const { soldier, state } = useStore()
  const [tab, setTab] = useState<Tab>('home')
  const [overlay, setOverlay] = useState<Overlay>(null)
  const [updateV, setUpdateV] = useState<string | null>(null)
  // Высота нативного рекламного баннера (px). Ноль — баннера нет (веб или не загрузился).
  const [adH, setAdH] = useState(0)
  const headerRef = useRef<HTMLElement | null>(null)
  const dockRef = useRef<HTMLDivElement | null>(null)

  // Нативный баннер Yandex: показываем один раз при старте и приподнимаем
  // интерфейс на его высоту, чтобы реклама не перекрывала нижнюю навигацию.
  useEffect(() => {
    if (!isAndroidNative()) return
    let alive = true
    void YandexAds.showBanner({ adUnitId: YANDEX_BANNER_ID, position: 'bottom' })
      .then((res) => {
        if (alive && res?.height) setAdH(res.height)
      })
      .catch(() => {
        /* нет рекламы — просто ничего не сдвигаем */
      })
    return () => {
      alive = false
    }
  }, [])

  // Меряем реальные высоты шапки и нижнего дока и кладём в CSS-переменные.
  // На них опирается высота чата: лента и поле ввода занимают экран ровно,
  // без «обрезания» и без зазоров на разных телефонах.
  useEffect(() => {
    const head = headerRef.current
    const dock = dockRef.current
    const apply = () => {
      if (head) document.documentElement.style.setProperty('--head', `${head.offsetHeight}px`)
      if (dock) document.documentElement.style.setProperty('--dock', `${dock.offsetHeight}px`)
    }
    apply()
    const ro = new ResizeObserver(apply)
    if (head) ro.observe(head)
    if (dock) ro.observe(dock)
    window.addEventListener('orientationchange', apply)
    return () => {
      ro.disconnect()
      window.removeEventListener('orientationchange', apply)
    }
  }, [soldier, tab, overlay])

  // Фоновый скан новых версий — не чаще раза в сутки, через несколько секунд
  // после запуска, чтобы не мешать старту. Если есть обновление — подскажем.
  // На Android, если приложение стоит из RuStore, обновляемся «изнутри» через
  // RuStore In-App Update; иначе — по старой схеме (GitHub Releases).
  useEffect(() => {
    let alive = true
    const t = window.setTimeout(async () => {
      if (await rustoreCheck()) {
        if (!alive) return
        setUpdateV('RuStore')
        toast('Доступно обновление', {
          description: 'Новая версия в RuStore — обновись в один тап',
          action: { label: 'Обновить', onAction: () => void rustoreStartUpdate('flexible') },
        })
        return
      }
      const u = await maybeAutoCheck()
      if (!alive || !u) return
      setUpdateV(u.latest)
      toast(`Доступно обновление v${u.latest}`, {
        description: 'Открой «Настройки» и скачай новую версию',
        action: { label: 'Открыть', onAction: () => setOverlay('settings') },
      })
    }, 2600)
    return () => {
      alive = false
      window.clearTimeout(t)
    }
  }, [])

  // Первичная настройка — пока нет ни одного бойца.
  if (!soldier) {
    return (
      <div className="relative z-10 mx-auto min-h-[100dvh] w-full max-w-md">
        <Aurora photo={state.bgPhoto} />
        <Setup />
        <GlassToaster labels={{ less: 'Свернуть', clear: 'Очистить' }} title="Уведомления" />
      </div>
    )
  }

  const p = progress(soldier)

  return (
    <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-md flex-col">
      <Aurora photo={state.bgPhoto} />

      {/* ── Шапка ─────────────────────────────────────────────────────────── */}
      <header ref={headerRef} className="safe-t sticky top-0 z-20 flex items-center gap-3 px-4 pb-2">
        {/* Прогрессивное размытие под шапкой: контент, уезжающий вверх, мутнеет */}
        <div className="head-blur pointer-events-none absolute inset-x-0 top-0 -z-10 h-[130%]" aria-hidden />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[22px] leading-none font-extrabold tracking-tight text-white">
            ДМБ
            <span className="glow-pulse ml-1.5 align-middle text-[var(--glow)]">·</span>
            <span className="ml-1.5 align-middle text-[12px] font-bold tracking-normal text-white/50">
              {p.daysLeft > 0 ? `${p.daysLeft} ${daysWord(p.daysLeft)}` : 'дембель!'}
            </span>
          </h1>
          <p className="mt-1 truncate text-[11.5px] font-semibold text-white/45">
            {soldier.name} · {soldier.branch}
          </p>
        </div>

        <div className="relative">
          <GlassButton
            size="md"
            icon={<HugeiconsIcon icon={Settings01Icon} />}
            onClick={() => setOverlay((v) => (v === 'settings' ? null : 'settings'))}
            aria-label="Настройки"
          />
          {/* Точка-намёк: есть новая версия */}
          {updateV && (
            <span className="pointer-events-none absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-[var(--glow)] ring-2 ring-[var(--ink)]" />
          )}
        </div>
      </header>

      {/* ── Экран ─────────────────────────────────────────────────────────── */}
      <main
        className="flex-1 px-4 pt-1 pb-[var(--dock)]"
        style={{ contain: 'layout paint', paddingBottom: adH ? `calc(var(--dock) + ${adH}px)` : undefined }}
      >
        <Suspense fallback={<ScreenFallback />}>
          <div key={overlay ?? tab} className="screen-in">
            {overlay === 'settings' ? (
              <Settings onBack={() => setOverlay(null)} />
            ) : tab === 'home' ? (
              <Overview onOpenEvents={() => setTab('events')} />
            ) : tab === 'events' ? (
              <Events />
            ) : tab === 'chat' ? (
              <Chat />
            ) : (
              <Album />
            )}
          </div>
        </Suspense>
      </main>

      {/* ── Размытие снизу: контент под доком мутнеет, панель всегда видно ─── */}
      <div
        className="bottom-blur pointer-events-none fixed inset-x-0 bottom-0 z-20"
        style={{ bottom: adH || undefined }}
        aria-hidden
      />

      {/* ── Реклама a-ads (веб) + нижняя навигация. На Android под доком
             лежит нативный баннер Yandex, поэтому док приподнят на его высоту. ─── */}
      <div
        ref={dockRef}
        className="safe-b pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2 pt-2"
        style={{ bottom: adH || undefined }}
      >
        <AAds />
        <div className="pointer-events-auto px-4">
          <div className="panel rounded-full p-1.5">
            <GlassTabs
              aria-label="Разделы"
              size="md"
              highlightClassName="bg-[var(--glow)]/22"
              options={TABS}
              value={tab}
              onValueChange={(v) => {
                setOverlay(null)
                setTab(v)
              }}
            />
          </div>
        </div>
      </div>

      <GlassToaster labels={{ less: 'Свернуть', clear: 'Очистить' }} title="Уведомления" />
    </div>
  )
}

function App() {
  // Подсказка про установку на домашний экран — один раз.
  useEffect(() => {
    const id = window.setTimeout(() => {
      if (localStorage.getItem('dmb.install.tip')) return
      localStorage.setItem('dmb.install.tip', '1')
      toast('Установи на главный экран', {
        description: 'Меню браузера → «На экран Домой». Таймер будет как приложение.',
      })
    }, 4200)
    return () => window.clearTimeout(id)
  }, [])

  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}

export default App
