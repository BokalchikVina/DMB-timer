// Анимированные стикеры в стиле Telegram.
//
// Каждый стикер — лёгкий SVG с SMIL-анимацией внутри: ничего не грузим из сети и
// не тянем тяжёлый движок, поэтому на телефоне они живые, но дешёвые. В чате
// стикер передаётся как обычный текст-код (":st:salute"), поэтому сервер Chase не
// нужен — сообщение остаётся текстовым, а на экране рисуется анимация.
import { useId } from 'react'

export type StickerId =
  | 'salute'
  | 'march'
  | 'medal'
  | 'flag'
  | 'home'
  | 'fire'
  | 'tank'
  | 'jet'
  | 'heart'
  | 'star'
  | 'letter'
  | 'tea'

export const STICKERS: { id: StickerId; label: string }[] = [
  { id: 'salute', label: 'Честь' },
  { id: 'march', label: 'Шагом марш' },
  { id: 'medal', label: 'Медаль' },
  { id: 'flag', label: 'Флаг' },
  { id: 'home', label: 'Дом' },
  { id: 'fire', label: 'Костёр' },
  { id: 'tank', label: 'Танк' },
  { id: 'jet', label: 'Авиация' },
  { id: 'heart', label: 'Сердце' },
  { id: 'star', label: 'Звезда' },
  { id: 'letter', label: 'Письмо домой' },
  { id: 'tea', label: 'Чай' },
]

const PREFIX = ':st:'

export const stickerCode = (id: StickerId) => `${PREFIX}${id}`

/** Если текст — код стикера, вернёт его id, иначе null. */
export function parseSticker(text: string): StickerId | null {
  if (!text.startsWith(PREFIX)) return null
  const id = text.slice(PREFIX.length) as StickerId
  return STICKERS.some((s) => s.id === id) ? id : null
}

export function Sticker({ id, size = 96 }: { id: StickerId; size?: number }) {
  const uid = useId().replace(/[:]/g, '')
  return (
    <svg viewBox="0 0 96 96" width={size} height={size} role="img" aria-label={id}>
      {id === 'salute' && <Salute uid={uid} />}
      {id === 'march' && <March uid={uid} />}
      {id === 'medal' && <Medal uid={uid} />}
      {id === 'flag' && <Flag uid={uid} />}
      {id === 'home' && <Home uid={uid} />}
      {id === 'fire' && <Fire uid={uid} />}
      {id === 'tank' && <Tank uid={uid} />}
      {id === 'jet' && <Jet uid={uid} />}
      {id === 'heart' && <Heart uid={uid} />}
      {id === 'star' && <Star uid={uid} />}
      {id === 'letter' && <Letter uid={uid} />}
      {id === 'tea' && <Tea uid={uid} />}
    </svg>
  )
}

/** Панель выбора стикера под полем ввода. */
export function StickerPicker({ onPick, className = '' }: { onPick: (id: StickerId) => void; className?: string }) {
  return (
    <div className={`flex gap-2 overflow-x-auto pb-1 ${className}`}>
      {STICKERS.map((s) => (
        <button
          key={s.id}
          type="button"
          onClick={() => onPick(s.id)}
          aria-label={s.label}
          title={s.label}
          className="press grid size-14 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/[0.05] hover:scale-105 hover:border-white/20"
        >
          <Sticker id={s.id} size={42} />
        </button>
      ))}
    </div>
  )
}

// ── Стикеры ────────────────────────────────────────────────────────────────

function Salute({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
      </defs>
      <circle cx="48" cy="48" r="46" fill={`url(#${uid}bg)`} />
      <ellipse cx="48" cy="72" rx="27" ry="18" fill="#064e3b" opacity="0.5" />
      <rect x="35" y="46" width="26" height="34" rx="9" fill="#166534" />
      <rect x="35" y="61" width="26" height="5" fill="#052e16" opacity="0.55" />
      <rect x="29" y="48" width="9" height="19" rx="4.5" fill="#15803d" />
      <circle cx="48" cy="34" r="12" fill="#f1c9a5" />
      <path d="M34 31 q14 -15 28 0 l0 3 q-14 -7 -28 0 z" fill="#14532d" />
      <circle cx="44" cy="34" r="1.6" fill="#292524" />
      <circle cx="52" cy="34" r="1.6" fill="#292524" />
      <path d="M44 40 q4 3 8 0" stroke="#b45309" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <g>
        <animateTransform
          attributeName="transform"
          type="rotate"
          values="0 62 50; -54 62 50; -54 62 50; 0 62 50"
          keyTimes="0;0.2;0.78;1"
          keySplines="0.34 0 0.2 1;0 0 1 1;0.34 0 0.2 1"
          calcMode="spline"
          dur="2.6s"
          repeatCount="indefinite"
        />
        <rect x="58" y="48" width="9" height="22" rx="4.5" fill="#16a34a" />
        <circle cx="62.5" cy="48" r="5.2" fill="#f1c9a5" />
      </g>
    </>
  )
}

function March({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <circle cx="48" cy="48" r="46" fill={`url(#${uid}bg)`} />
      <ellipse cx="48" cy="78" rx="26" ry="7" fill="#78350f" opacity="0.4" />
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 -3; 0 0" dur="0.6s" repeatCount="indefinite" />
        <rect x="37" y="30" width="22" height="30" rx="8" fill="#1c1917" />
        <circle cx="48" cy="22" r="9.5" fill="#f1c9a5" />
        <path d="M40 19 q8 -9 16 0 z" fill="#0c4a6e" />
        <rect x="37" y="42" width="22" height="4" fill="#0c4a6e" />
      </g>
      <g>
        <animateTransform
          attributeName="transform"
          type="rotate"
          values="22 48 58; -22 48 58; 22 48 58"
          dur="0.6s"
          repeatCount="indefinite"
        />
        <rect x="44" y="58" width="8" height="22" rx="4" fill="#292524" />
        <rect x="42" y="76" width="13" height="6" rx="3" fill="#0c4a6e" />
      </g>
      <g>
        <animateTransform
          attributeName="transform"
          type="rotate"
          values="-22 48 58; 22 48 58; -22 48 58"
          dur="0.6s"
          repeatCount="indefinite"
        />
        <rect x="44" y="58" width="8" height="22" rx="4" fill="#1c1917" />
        <rect x="41" y="76" width="13" height="6" rx="3" fill="#0c4a6e" />
      </g>
      <g>
        <animateTransform
          attributeName="transform"
          type="rotate"
          values="-18 34 40; 18 34 40; -18 34 40"
          dur="0.6s"
          repeatCount="indefinite"
        />
        <rect x="30" y="40" width="8" height="18" rx="4" fill="#292524" />
      </g>
      <g>
        <animateTransform
          attributeName="transform"
          type="rotate"
          values="18 62 40; -18 62 40; 18 62 40"
          dur="0.6s"
          repeatCount="indefinite"
        />
        <rect x="58" y="40" width="8" height="18" rx="4" fill="#292524" />
      </g>
    </>
  )
}

function Medal({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id={`${uid}me`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff7cc" />
          <stop offset="50%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <circle cx="48" cy="48" r="46" fill={`url(#${uid}bg)`} />
      <path d="M34 14 L48 46 L62 14 L54 14 L48 30 L42 14 Z" fill="#1d4ed8" />
      <path d="M34 14 L48 46 L62 14 Z" fill="#2563eb" opacity="0.7" />
      <circle cx="48" cy="58" r="22" fill={`url(#${uid}me)`} stroke="#92400e" strokeWidth="2" />
      <path d="M48 46 l3.6 7.6 8.4 1.1 -6.1 5.8 1.5 8.3 -7.4 -3.9 -7.4 3.9 1.5 -8.3 -6.1 -5.8 8.4 -1.1 z" fill="#b45309" />
      <g>
        <animateTransform attributeName="transform" type="translate" values="-30 -30; 30 30" dur="2.2s" repeatCount="indefinite" />
        <rect x="26" y="34" width="10" height="60" fill="#ffffff" opacity="0.35" transform="rotate(35 31 64)" />
      </g>
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 -2; 0 0" dur="1.6s" repeatCount="indefinite" />
      </g>
    </>
  )
}

function Flag({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>
      </defs>
      <circle cx="48" cy="48" r="46" fill={`url(#${uid}bg)`} />
      <ellipse cx="48" cy="82" rx="30" ry="6" fill="#0c4a6e" opacity="0.4" />
      <rect x="22" y="16" width="4" height="62" rx="2" fill="#e5e7eb" />
      <circle cx="24" cy="14" r="3.5" fill="#fbbf24" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0 0; 0 -3.5; 0 2; 0 0"
            keyTimes="0;0.3;0.65;1"
            dur={`${1.5 + i * 0.25}s`}
            repeatCount="indefinite"
          />
          <rect x={26 + i * 13} y="20" width="14" height="30" fill={['#f8fafc', '#2563eb', '#dc2626'][i]} />
        </g>
      ))}
    </>
  )
}

function Home({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#818cf8" />
          <stop offset="100%" stopColor="#4338ca" />
        </linearGradient>
      </defs>
      <circle cx="48" cy="48" r="46" fill={`url(#${uid}bg)`} />
      <rect x="60" y="26" width="7" height="16" rx="2" fill="#3730a3" />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx="63" cy="24" r="3.5" fill="#e0e7ff" opacity="0.5">
          <animate attributeName="cy" values="24;8" dur="2.4s" begin={`${i * 0.8}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.55;0" dur="2.4s" begin={`${i * 0.8}s`} repeatCount="indefinite" />
        </circle>
      ))}
      <path d="M22 50 L48 28 L74 50 L74 78 L22 78 Z" fill="#312e81" />
      <path d="M18 52 L48 26 L78 52 L74 56 L48 33 L22 56 Z" fill="#475569" />
      <rect x="42" y="58" width="13" height="20" rx="2" fill="#a16207" />
      <rect x="30" y="56" width="9" height="9" rx="2" fill="#fde68a">
        <animate attributeName="opacity" values="1;0.45;1" dur="1.8s" repeatCount="indefinite" />
      </rect>
      <rect x="58" y="56" width="9" height="9" rx="2" fill="#fde68a">
        <animate attributeName="opacity" values="0.5;1;0.5" dur="1.8s" repeatCount="indefinite" />
      </rect>
    </>
  )
}

function Fire({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7c2d12" />
          <stop offset="100%" stopColor="#1c1917" />
        </linearGradient>
        <linearGradient id={`${uid}fl`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#f97316" />
          <stop offset="60%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#fef08a" />
        </linearGradient>
      </defs>
      <circle cx="48" cy="48" r="46" fill={`url(#${uid}bg)`} />
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0; -1.5 -4; 1.5 -2; 0 0" dur="0.9s" repeatCount="indefinite" />
        <path d="M48 30 q10 14 6 22 q6 -3 6 -12 q9 16 -1 26 q-6 6 -13 4 q-9 -2 -11 -12 q-2 -9 5 -16 q2 -3 8 -12 z" fill={`url(#${uid}fl)`} />
        <path d="M48 46 q5 8 2 13 q4 -2 4 -8 q5 9 -1 15 q-5 4 -9 0 q-4 -5 -1 -11 q1 -3 5 -9 z" fill="#fff7ed" opacity="0.85" />
      </g>
      <rect x="28" y="70" width="40" height="7" rx="3.5" fill="#7c2d12" transform="rotate(-10 48 73)" />
      <rect x="28" y="70" width="40" height="7" rx="3.5" fill="#92400e" transform="rotate(10 48 73)" />
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} cx={38 + i * 7} cy="58" r="1.8" fill="#fbbf24">
          <animate attributeName="cy" values="58;30" dur="2s" begin={`${i * 0.5}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;0" dur="2s" begin={`${i * 0.5}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </>
  )
}

function Tank({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="100%" stopColor="#15803d" />
        </linearGradient>
      </defs>
      <circle cx="48" cy="48" r="46" fill={`url(#${uid}bg)`} />
      <ellipse cx="48" cy="83" rx="32" ry="6" fill="#052e16" opacity="0.4" />
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 -2; 0 0" dur="1.5s" repeatCount="indefinite" />
        {/* Гусеницы «едут» бегущим пунктиром. */}
        <rect x="14" y="60" width="68" height="20" rx="10" fill="#1c1917" />
        <rect x="14" y="60" width="68" height="20" rx="10" fill="none" stroke="#57534e" strokeWidth="2.5" strokeDasharray="6 6">
          <animate attributeName="stroke-dashoffset" values="0; -12" dur="0.55s" repeatCount="indefinite" />
        </rect>
        <circle cx="28" cy="70" r="5" fill="#292524" />
        <circle cx="48" cy="70" r="5" fill="#292524" />
        <circle cx="68" cy="70" r="5" fill="#292524" />
        {/* Корпус */}
        <path d="M18 60 L25 47 H71 L78 60 Z" fill="#166534" />
        <rect x="24" y="43" width="48" height="8" rx="3" fill="#14532d" />
        {/* Башня раскачивается, ствол едет вместе с ней. */}
        <ellipse cx="48" cy="41" rx="15" ry="9" fill="#15803d" />
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-6 48 41; 6 48 41; -6 48 41" dur="3s" repeatCount="indefinite" />
          <rect x="60" y="38" width="27" height="6" rx="3" fill="#052e16" />
          <circle cx="48" cy="33" r="3.5" fill="#052e16" opacity="0.6" />
        </g>
      </g>
    </>
  )
}

function Jet({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0369a1" />
        </linearGradient>
      </defs>
      <circle cx="48" cy="48" r="46" fill={`url(#${uid}bg)`} />
      {/* Инверсионный след. */}
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={22 - i * 8} cy={63 + i * 3} r={2.6 - i * 0.6} fill="#e0f2fe">
          <animate attributeName="opacity" values="0.9;0" dur="1.5s" begin={`${i * 0.35}s`} repeatCount="indefinite" />
        </circle>
      ))}
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 -4; 0 0" dur="1.5s" repeatCount="indefinite" />
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-6 48 46; 6 48 46; -6 48 46" dur="3s" repeatCount="indefinite" />
          <path d="M42 46 L32 28 L40 28 L56 44 Z" fill="#94a3b8" />
          <path d="M42 50 L34 66 L42 64 L56 51 Z" fill="#94a3b8" />
          <path d="M30 50 L66 40 L79 44 L66 50 L34 58 Z" fill="#e5e7eb" />
          <path d="M30 50 L66 40 L79 44 L66 50 Z" fill="#cbd5e1" />
          <circle cx="35" cy="50" r="3" fill="#38bdf8" opacity="0.85" />
        </g>
      </g>
    </>
  )
}

function Heart({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="100%" stopColor="#be123c" />
        </linearGradient>
        <linearGradient id={`${uid}ht`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fecdd3" />
          <stop offset="100%" stopColor="#e11d48" />
        </linearGradient>
      </defs>
      <circle cx="48" cy="48" r="46" fill={`url(#${uid}bg)`} />
      {/* Сердце бьётся — масштаб вокруг центра. */}
      <g transform="translate(48 48)">
        <g>
          <animateTransform
            attributeName="transform"
            type="scale"
            values="1; 1.16; 1; 1.08; 1"
            keyTimes="0; 0.14; 0.28; 0.42; 1"
            dur="1.2s"
            repeatCount="indefinite"
          />
          <g transform="translate(-48 -48)">
            <path
              d="M48 78 C18 58 16 38 30 29 C41 22 48 32 48 32 C48 32 55 22 66 29 C80 38 78 58 48 78 Z"
              fill={`url(#${uid}ht)`}
            />
            <path d="M34 40 C36 34 42 33 45 36" stroke="#fff1f2" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.7" />
          </g>
        </g>
      </g>
      {/* Маленькие сердечки улетают вверх. */}
      {[0, 1].map((i) => (
        <g key={i}>
          <animateTransform attributeName="transform" type="translate" values="0 6; 0 -20" dur="2.6s" begin={`${i * 1.3}s`} repeatCount="indefinite" />
          <path d={`M${28 + i * 40} 30 c-4 -4 -10 -3 -10 3 c0 5 10 11 10 11 c0 0 10 -6 10 -11 c0 -6 -6 -7 -10 -3 z`} fill="#fecdd3" opacity="0.9">
            <animate attributeName="opacity" values="0; 0.95; 0.95; 0" dur="2.6s" begin={`${i * 1.3}s`} repeatCount="indefinite" />
          </path>
        </g>
      ))}
    </>
  )
}

function Star({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id={`${uid}st`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="55%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <circle cx="48" cy="48" r="46" fill={`url(#${uid}bg)`} />
      <g>
        <animateTransform
          attributeName="transform"
          type="rotate"
          values="0 48 48; 8 48 48; 0 48 48; -8 48 48; 0 48 48"
          dur="4s"
          repeatCount="indefinite"
        />
        <path
          d="M48 18 L55.6 39.5 L76.5 40.7 L60.4 54 L65.6 74.3 L48 63 L30.4 74.3 L35.6 54 L19.5 40.7 L40.4 39.5 Z"
          fill={`url(#${uid}st)`}
          stroke="#92400e"
          strokeWidth="1.4"
        />
      </g>
      {/* Пробегающий блик. */}
      <g>
        <animateTransform attributeName="transform" type="translate" values="-30 -30; 30 30" dur="2s" repeatCount="indefinite" />
        <rect x="24" y="30" width="8" height="52" fill="#ffffff" opacity="0.35" transform="rotate(38 28 56)" />
      </g>
      {/* Искры. */}
      {[
        { cx: 24, cy: 26 },
        { cx: 74, cy: 30 },
        { cx: 70, cy: 74 },
      ].map((s, i) => (
        <circle key={i} cx={s.cx} cy={s.cy} r="2" fill="#fffbeb">
          <animate attributeName="opacity" values="0;1;0" dur="1.6s" begin={`${i * 0.5}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </>
  )
}

function Letter({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#4c1d95" />
        </linearGradient>
      </defs>
      <circle cx="48" cy="48" r="46" fill={`url(#${uid}bg)`} />
      {/* Сердечко вылетает из конверта. */}
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 10; 0 -20" dur="2.6s" repeatCount="indefinite" />
        <path d="M48 34 c-5 -6 -14 -4 -14 3 c0 7 14 16 14 16 c0 0 14 -9 14 -16 c0 -7 -9 -9 -14 -3 z" fill="#f472b6">
          <animate attributeName="opacity" values="0; 1; 1; 0" keyTimes="0; 0.18; 0.72; 1" dur="2.6s" repeatCount="indefinite" />
        </path>
      </g>
      <rect x="20" y="42" width="56" height="36" rx="5" fill="#f5f3ff" />
      <path d="M22 46 L48 62 L74 46" fill="none" stroke="#ddd6fe" strokeWidth="2" />
      {/* Клапан открывается и закрывается. */}
      <g>
        <animateTransform
          attributeName="transform"
          type="rotate"
          values="0 48 44; -160 48 44; -160 48 44; 0 48 44"
          keyTimes="0; 0.32; 0.86; 1"
          dur="3.6s"
          repeatCount="indefinite"
        />
        <path d="M20 44 L48 62 L76 44 Z" fill="#ddd6fe" />
        <path d="M20 44 L48 62 L76 44" fill="none" stroke="#c4b5fd" strokeWidth="2" />
      </g>
    </>
  )
}

function Tea({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fcd34d" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>
      <circle cx="48" cy="48" r="46" fill={`url(#${uid}bg)`} />
      {/* Пар поднимается и тает. */}
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M${38 + i * 9} 42 q4 -6 0 -12 q-4 -6 0 -12`}
          fill="none"
          stroke="#fff7ed"
          strokeWidth="2.4"
          strokeLinecap="round"
        >
          <animate attributeName="opacity" values="0.1; 0.8; 0.1" dur="2.4s" begin={`${i * 0.5}s`} repeatCount="indefinite" />
          <animateTransform attributeName="transform" type="translate" values="0 8; 0 -8" dur="2.4s" begin={`${i * 0.5}s`} repeatCount="indefinite" />
        </path>
      ))}
      {/* Ручка кружки. */}
      <path d="M68 56 a10 10 0 0 1 0 18" fill="none" stroke="#e5e7eb" strokeWidth="4.5" />
      {/* Сама кружка. */}
      <path d="M28 52 H68 V74 a7 7 0 0 1 -7 7 H35 a7 7 0 0 1 -7 -7 Z" fill="#f8fafc" />
      <ellipse cx="48" cy="52" rx="20" ry="5.5" fill="#fde68a" />
      <path d="M48 60 l2.4 5 5.4 0.7 -3.9 3.7 1 5.3 -4.9 -2.6 -4.9 2.6 1 -5.3 -3.9 -3.7 5.4 -0.7 z" fill="#b45309" opacity="0.75" />
    </>
  )
}
