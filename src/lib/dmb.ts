// ДМБ Таймер — вся логика про службу: даты, прогресс, темы, сохранение.

export const DAY = 86_400_000

/** Срок службы по призыву. */
export type TermPreset = { id: string; label: string; days: number }
export const TERMS: TermPreset[] = [
  { id: '12m', label: '12 месяцев · 365 дней', days: 365 },
  { id: '548', label: '18 месяцев · 548 дней', days: 548 },
  { id: 'partial', label: '9 месяцев · 273 дня', days: 273 },
  { id: 'custom', label: 'Свой срок…', days: 0 },
]

export type Soldier = {
  id: string
  name: string
  /** Дата призыва, ISO YYYY-MM-DD. */
  start: string
  termDays: number
  /** Род войск / часть (для красоты и подписи). */
  branch: string
  /** Личное фото (data URL, сжатое). */
  avatar?: string | null
}

export type DmbEvent = {
  id: string
  title: string
  /** ISO YYYY-MM-DD. */
  date: string
  builtin?: boolean
}

/** Фото со службы. Сам файл лежит в скрытой папке, здесь — только метаданные. */
export type AlbumPhoto = {
  id: string
  name: string
  addedAt: number
}

/** Рода войск — общие и для настроек, и для чата. */
export const BRANCHES = ['Сухопутные', 'ВДВ', 'ВМФ', 'ВКС', 'РВСН', 'Морпехи', 'Росгвардия', 'Погранвойска']

/** Ключ пула чата для рода войск (латиница, без пробелов). */
export function branchKey(branch: string): string {
  const map: Record<string, string> = {
    Сухопутные: 'ground',
    ВДВ: 'vdv',
    ВМФ: 'navy',
    ВКС: 'vks',
    РВСН: 'rvsn',
    Морпехи: 'marines',
    Росгвардия: 'rosgvard',
    Погранвойска: 'border',
  }
  return map[branch] ?? 'common'
}

export type AppState = {
  version: 1
  soldiers: Soldier[]
  activeId: string | null
  themeId: string
  eveningSummary: boolean
  eveningTime: string
  events: DmbEvent[]
  launches: number
  /** Фон приложения — своё фото (data URL). */
  bgPhoto: string | null
  /** Фото со службы (метаданные; файлы — в скрытой папке). */
  album: AlbumPhoto[]
  /** Анонимный ник для чата. */
  chatNick: string | null
  /** Привязанный Telegram: @username без «@», либо null. */
  telegram: string | null
}

let seq = 0
export const uid = (p = 'id') => `${p}_${Date.now().toString(36)}_${(seq++).toString(36)}`

/** Локальная полночь даты: сравниваем «дни», а не мгновения. */
export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

/** «YYYY-MM-DD» → локальная полночь. */
export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1)
}

/** Date → «YYYY-MM-DD». */
export function toISO(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function addDays(iso: string, days: number): Date {
  const d = parseISO(iso)
  d.setDate(d.getDate() + days)
  return d
}

export type Progress = {
  startMs: number
  endMs: number
  nowMs: number
  totalMs: number
  elapsedMs: number
  leftMs: number
  /** 0..1 */
  percent: number
  daysPassed: number
  daysLeft: number
  hoursLeft: number
  minutesLeft: number
  secondsLeft: number
  monthsPassed: number
  weeksPassed: number
  weeksLeft: number
  done: boolean
  notStarted: boolean
}

export function demobDate(s: Soldier): Date {
  return addDays(s.start, s.termDays)
}

/** Прогресс службы на момент nowMs (ms). */
export function progress(s: Soldier, nowMs: number = Date.now()): Progress {
  const startMs = parseISO(s.start).getTime()
  const endMs = addDays(s.start, s.termDays).getTime()
  const totalMs = Math.max(1, endMs - startMs)
  const elapsedMs = Math.min(Math.max(nowMs - startMs, 0), totalMs)
  const leftMs = Math.max(endMs - nowMs, 0)
  const percent = Math.min(1, Math.max(0, elapsedMs / totalMs))

  const daysPassed = Math.floor(elapsedMs / DAY)
  const daysLeft = Math.ceil(leftMs / DAY)
  const h = Math.floor((leftMs % DAY) / 3_600_000)
  const m = Math.floor((leftMs % 3_600_000) / 60_000)
  const sec = Math.floor((leftMs % 60_000) / 1000)

  return {
    startMs,
    endMs,
    nowMs,
    totalMs,
    elapsedMs,
    leftMs,
    percent,
    daysPassed,
    daysLeft,
    hoursLeft: daysLeft > 0 ? h : 0,
    minutesLeft: daysLeft > 0 ? m : 0,
    secondsLeft: daysLeft > 0 ? sec : 0,
    monthsPassed: Math.floor(daysPassed / 30.4375),
    weeksPassed: Math.floor(daysPassed / 7),
    weeksLeft: Math.ceil(daysLeft / 7),
    done: nowMs >= endMs,
    notStarted: nowMs < startMs,
  }
}

export type Milestone = { id: string; title: string; emoji: string; date: Date; day: number }

/** Ключевые вехи службы относительно даты призыва и срока. */
export function milestones(s: Soldier): Milestone[] {
  const list: Milestone[] = [
    { id: 'call', title: 'Призыв', emoji: '🎖️', date: addDays(s.start, 0), day: 0 },
    { id: 'oath', title: 'Присяга', emoji: '🤝', date: addDays(s.start, 30), day: 30 },
    { id: 'd100', title: '100 дней службы', emoji: '💯', date: addDays(s.start, 100), day: 100 },
    { id: 'half', title: 'Экватор службы', emoji: '🌗', date: addDays(s.start, Math.round(s.termDays / 2)), day: Math.round(s.termDays / 2) },
  ]
  if (s.termDays >= 300) list.push({ id: 'd300', title: '300 дней', emoji: '🔥', date: addDays(s.start, 300), day: 300 })
  list.push({ id: 'demob', title: 'Дембель', emoji: '🏆', date: addDays(s.start, s.termDays), day: s.termDays })
  return list
}

// ── Форматирование ─────────────────────────────────────────────────────────

const MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']

export function fmtDate(d: Date): string {
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

export function fmtShort(d: Date): string {
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`
}

/** «1234» → «1 234» (неразрывные пробелы). */
export function group(n: number): string {
  return n.toLocaleString('ru-RU')
}

export function plural(n: number, one: string, few: string, many: string): string {
  const a = Math.abs(n) % 100
  const b = a % 10
  if (a > 10 && a < 20) return many
  if (b > 1 && b < 5) return few
  if (b === 1) return one
  return many
}

export function daysWord(n: number): string {
  return plural(n, 'день', 'дня', 'дней')
}

export function fmtClock(h: number, m: number, s: number): string {
  const p = (x: number) => String(x).padStart(2, '0')
  return `${p(h)}:${p(m)}:${p(s)}`
}

// ── Темы ───────────────────────────────────────────────────────────────────

export type AccentTheme = {
  id: string
  name: string
  swatch: [string, string]
  vars: Record<string, string>
}

export const THEMES: AccentTheme[] = [
  {
    id: 'aurora',
    name: 'Полярное сияние',
    swatch: ['#38bdf8', '#2dd4bf'],
    vars: {
      '--wave-1': '#38bdf8', '--wave-2': '#22d3ee', '--wave-3': '#2dd4bf', '--wave-4': '#a7f3d0',
      '--aur-1': '#0ea5e9', '--aur-2': '#2dd4bf', '--aur-3': '#7c3aed', '--glow': '#22d3ee', '--accent': '#22d3ee',
    },
  },
  {
    id: 'sunset',
    name: 'Закат в части',
    swatch: ['#fbbf24', '#fb7185'],
    vars: {
      '--wave-1': '#f59e0b', '--wave-2': '#fbbf24', '--wave-3': '#fb7185', '--wave-4': '#fecdd3',
      '--aur-1': '#f97316', '--aur-2': '#fb7185', '--aur-3': '#a21caf', '--glow': '#fb7185', '--accent': '#fb7185',
    },
  },
  {
    id: 'cosmos',
    name: 'Космос',
    swatch: ['#a78bfa', '#60a5fa'],
    vars: {
      '--wave-1': '#7c3aed', '--wave-2': '#a78bfa', '--wave-3': '#60a5fa', '--wave-4': '#c7d2fe',
      '--aur-1': '#6366f1', '--aur-2': '#a78bfa', '--aur-3': '#0ea5e9', '--glow': '#a78bfa', '--accent': '#a78bfa',
    },
  },
  {
    id: 'emerald',
    name: 'Изумруд',
    swatch: ['#4ade80', '#22d3ee'],
    vars: {
      '--wave-1': '#22c55e', '--wave-2': '#4ade80', '--wave-3': '#22d3ee', '--wave-4': '#bbf7d0',
      '--aur-1': '#16a34a', '--aur-2': '#22d3ee', '--aur-3': '#0f766e', '--glow': '#4ade80', '--accent': '#4ade80',
    },
  },
  {
    id: 'gold',
    name: 'Кровь и золото',
    swatch: ['#facc15', '#ef4444'],
    vars: {
      '--wave-1': '#eab308', '--wave-2': '#facc15', '--wave-3': '#f97316', '--wave-4': '#fef08a',
      '--aur-1': '#ca8a04', '--aur-2': '#f97316', '--aur-3': '#b91c1c', '--glow': '#facc15', '--accent': '#facc15',
    },
  },
  {
    id: 'steel',
    name: 'Холодная сталь',
    swatch: ['#94a3b8', '#38bdf8'],
    vars: {
      '--wave-1': '#64748b', '--wave-2': '#94a3b8', '--wave-3': '#38bdf8', '--wave-4': '#e2e8f0',
      '--aur-1': '#475569', '--aur-2': '#0ea5e9', '--aur-3': '#1e293b', '--glow': '#94a3b8', '--accent': '#94a3b8',
    },
  },
  {
    id: 'toxic',
    name: 'Неон-токсик',
    swatch: ['#a3e635', '#22d3ee'],
    vars: {
      '--wave-1': '#65a30d', '--wave-2': '#a3e635', '--wave-3': '#22d3ee', '--wave-4': '#ecfccb',
      '--aur-1': '#4d7c0f', '--aur-2': '#22d3ee', '--aur-3': '#7c3aed', '--glow': '#a3e635', '--accent': '#a3e635',
    },
  },
  {
    id: 'rose',
    name: 'Розовый дембель',
    swatch: ['#f472b6', '#a78bfa'],
    vars: {
      '--wave-1': '#db2777', '--wave-2': '#f472b6', '--wave-3': '#a78bfa', '--wave-4': '#fbcfe8',
      '--aur-1': '#ec4899', '--aur-2': '#a78bfa', '--aur-3': '#7c3aed', '--glow': '#f472b6', '--accent': '#f472b6',
    },
  },
]

export function themeById(id: string): AccentTheme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]
}

// ── Сохранение ─────────────────────────────────────────────────────────────

const KEY = 'dmb.state.v2'

export function defaultState(): AppState {
  return {
    version: 1,
    soldiers: [],
    activeId: null,
    themeId: 'aurora',
    eveningSummary: true,
    eveningTime: '21:00',
    events: [],
    launches: 0,
    bgPhoto: null,
    album: [],
    chatNick: null,
    telegram: null,
  }
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw) as Partial<AppState>
    return { ...defaultState(), ...parsed, version: 1 }
  } catch {
    return defaultState()
  }
}

export function saveState(s: AppState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* приватный режим — молча игнорируем */
  }
}
