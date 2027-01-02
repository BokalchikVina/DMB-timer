import { HugeiconsIcon } from '@hugeicons/react'
import {
  ArrowDown01Icon,
  ArrowRight01Icon,
  BubbleChatIcon,
  Cancel01Icon,
  CheckmarkCircle01Icon,
  Edit02Icon,
  SmileIcon,
} from '@hugeicons/core-free-icons'
import { useEffect, useRef, useState } from 'react'

import { GlassButton } from '@/components/liquid-glass'
import { GlassInput } from '@/components/liquid-glass/glass-input'
import { Sticker, StickerPicker, parseSticker, stickerCode, type StickerId } from '@/components/Stickers'
import { Chip } from '@/components/bits'
import {
  CHAT_POOLS,
  defaultNick,
  myChatUid,
  openChat,
  rememberNick,
  type ChatMessage,
  type ChatStatus,
  type ChatHandle,
} from '@/lib/chat'
import { useStore } from '@/lib/store'
import { branchKey } from '@/lib/dmb'

const MAX_KEEP = 200
/** Сообщения одного автора ближе этого времени склеиваем в «пачку», как в Telegram. */
const GROUP_MS = 5 * 60 * 1000

const STATUS: Record<ChatStatus, { label: string; color: string }> = {
  connecting: { label: 'соединяемся…', color: '#f59e0b' },
  online: { label: 'на связи', color: '#34d399' },
  offline: { label: 'нет связи', color: '#94a3b8' },
}

/** Цвет имени автора — стабильный по позывному, как палитра участников в группах. */
const NAME_COLORS = ['#7dd3fc', '#a78bfa', '#f472b6', '#fbbf24', '#34d399', '#fb923c', '#60a5fa', '#f87171']
const nameColor = (s: string) =>
  NAME_COLORS[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % NAME_COLORS.length]

const clock = (ts: number) =>
  new Date(ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })

const dayKey = (ts: number) => new Date(ts).toDateString()

/** «Сегодня» / «Вчера» / «12 июня» — разделитель дней над сообщением. */
function dayLabel(ts: number): string {
  const d = new Date(ts)
  const today = new Date()
  const yesterday = new Date(Date.now() - 86_400_000)
  if (d.toDateString() === today.toDateString()) return 'Сегодня'
  if (d.toDateString() === yesterday.toDateString()) return 'Вчера'
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })
}

export function Chat() {
  const { soldier, state, setChatNick } = useStore()
  const me = myChatUid()

  const [pool, setPool] = useState(() => branchKey(soldier?.branch ?? 'Сухопутные'))
  const [nick, setNick] = useState(() => state.chatNick ?? defaultNick())
  const [editingNick, setEditingNick] = useState(false)
  const [nickDraft, setNickDraft] = useState(nick)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [status, setStatus] = useState<ChatStatus>('connecting')
  const [draft, setDraft] = useState('')
  const [showStickers, setShowStickers] = useState(false)
  const [showJump, setShowJump] = useState(false)

  const handleRef = useRef<ChatHandle | null>(null)
  const seen = useRef<Set<string>>(new Set())
  const scrollRef = useRef<HTMLDivElement | null>(null)
  /** Держимся за низ, пока пользователь сам не отлистал вверх. */
  const stick = useRef(true)

  // Запоминаем позывной в профиле — он анонимный.
  useEffect(() => {
    if (!state.chatNick) setChatNick(nick)
    rememberNick(nick)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Подключаемся к пулу своего рода войск. При смене пула — переподключаемся.
  useEffect(() => {
    const push = (m: ChatMessage) => {
      if (seen.current.has(m.id)) return
      seen.current.add(m.id)
      setMessages((prev) => {
        const next = [...prev, m].sort((a, b) => a.ts - b.ts)
        return next.length > MAX_KEEP ? next.slice(next.length - MAX_KEEP) : next
      })
    }

    const h = openChat(pool, nick, push, setStatus)
    handleRef.current = h
    return () => {
      h.close()
      handleRef.current = null
    }
  }, [pool, nick])

  // Автопрокрутка к последнему сообщению (если мы у низа ленты).
  useEffect(() => {
    const el = scrollRef.current
    if (!el || !stick.current) return
    el.scrollTop = el.scrollHeight
  }, [messages, showStickers])

  // При открытии чата/смене пула — сразу вниз.
  useEffect(() => {
    stick.current = true
    setShowJump(false)
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [pool])

  const onScroll = () => {
    const el = scrollRef.current
    if (!el) return
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 90
    stick.current = nearBottom
    setShowJump(!nearBottom)
  }

  const jumpToBottom = () => {
    const el = scrollRef.current
    if (!el) return
    stick.current = true
    setShowJump(false)
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }

  const commit = (text: string) => {
    const m = handleRef.current?.send(text)
    if (m && !seen.current.has(m.id)) {
      seen.current.add(m.id)
      setMessages((prev) => {
        const next = [...prev, m].sort((a, b) => a.ts - b.ts)
        return next.length > MAX_KEEP ? next.slice(next.length - MAX_KEEP) : next
      })
    }
  }

  const send = () => {
    const text = draft.trim()
    if (!text) return
    commit(text)
    setDraft('')
    stick.current = true
  }

  const sendSticker = (id: StickerId) => {
    commit(stickerCode(id))
    setShowStickers(false)
    stick.current = true
  }

  const saveNick = () => {
    const n = nickDraft.trim().slice(0, 24) || defaultNick()
    setNick(n)
    setChatNick(n)
    rememberNick(n)
    setEditingNick(false)
    seen.current.clear()
    setMessages([])
  }

  const switchPool = (key: string) => {
    setPool(key)
    seen.current.clear()
    setMessages([])
  }

  const st = STATUS[status]
  const poolLabel = CHAT_POOLS.find((p) => p.key === pool)?.label ?? 'Чат'

  return (
    <div
      className="flex flex-col gap-2"
      style={{ height: 'calc(100dvh - var(--head, 68px) - var(--dock) - 0.25rem)' }}
    >
      {/* ── Шапка чата: название пула, статус и позывной ─────────────────── */}
      {!editingNick ? (
        <div className="rise flex shrink-0 items-center gap-2">
          <div className="panel flex min-w-0 flex-1 items-center gap-2.5 rounded-full py-1.5 pr-3 pl-1.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[var(--wave-1)]/40 to-[var(--wave-3)]/30 text-[var(--glow)]">
              <HugeiconsIcon icon={BubbleChatIcon} size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] leading-tight font-bold text-white">{poolLabel}</p>
              <p className="truncate text-[10.5px] text-white/45">анонимно · ты {nick}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setNickDraft(nick)
                setEditingNick(true)
              }}
              aria-label="Сменить позывной"
              className="press grid size-7 shrink-0 place-items-center rounded-full text-white/55"
            >
              <HugeiconsIcon icon={Edit02Icon} size={15} />
            </button>
          </div>
          <Chip className={status === 'online' ? 'border-[var(--glow)]/40 text-[var(--glow)]' : 'border-white/12'}>
            <span className="pulse-dot size-1.5 rounded-full" style={{ background: st.color }} />
            {st.label}
          </Chip>
        </div>
      ) : (
        <div className="rise panel flex shrink-0 items-center gap-2 rounded-full p-1.5">
          <GlassInput
            size="md"
            className="w-full"
            placeholder="Позывной"
            value={nickDraft}
            onValueChange={(v) => setNickDraft(v)}
          />
          <GlassButton
            material="tinted"
            className="bg-[var(--accent)] text-black"
            size="md"
            icon={<HugeiconsIcon icon={CheckmarkCircle01Icon} />}
            onClick={saveNick}
          >
            ОК
          </GlassButton>
          <GlassButton size="md" icon={<HugeiconsIcon icon={Cancel01Icon} />} onClick={() => setEditingNick(false)} />
        </div>
      )}

      {/* ── Пулы по родам войск ──────────────────────────────────────────── */}
      <div className="-mx-4 flex shrink-0 snap-x gap-1.5 overflow-x-auto px-4 pb-0.5">
        {CHAT_POOLS.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => switchPool(p.key)}
            className={`shrink-0 snap-start rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
              pool === p.key
                ? 'border-[var(--glow)]/60 bg-[var(--glow)]/12 text-white'
                : 'border-white/12 bg-white/[0.05] text-white/65'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* ── Лента сообщений ─────────────────────────────────────────────── */}
      <div className="panel relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[24px]">
        <div ref={scrollRef} onScroll={onScroll} className="chat-scroll flex-1 min-h-0 overflow-y-auto px-3 py-3">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
              <div className="float-y grid size-12 place-items-center rounded-2xl bg-white/5 text-[var(--glow)]">
                <HugeiconsIcon icon={BubbleChatIcon} size={22} />
              </div>
              <p className="font-display text-[15px] font-bold text-white">Тишина в эфире</p>
              <p className="max-w-[30ch] text-[12.5px] leading-snug text-white/50">
                Напиши первым. Чат общий и анонимный, история не хранится — сообщения живут, пока он открыт.
              </p>
            </div>
          ) : (
            messages.map((m, i) => {
              const mine = m.uid === me
              const prev = messages[i - 1]
              const next = messages[i + 1]
              const newDay = !prev || dayKey(prev.ts) !== dayKey(m.ts)
              const grouped = !!prev && !newDay && prev.uid === m.uid && m.ts - prev.ts < GROUP_MS
              const lastOfGroup =
                !next || next.uid !== m.uid || dayKey(next.ts) !== dayKey(m.ts) || next.ts - m.ts >= GROUP_MS
              const sticker = parseSticker(m.text)
              const color = nameColor(m.nick)

              return (
                <div key={m.id}>
                  {newDay && (
                    <div className="my-2 flex justify-center">
                      <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[10.5px] font-semibold tracking-wide text-white/45">
                        {dayLabel(m.ts)}
                      </span>
                    </div>
                  )}

                  <div className={`bubble-in flex items-end gap-2 ${grouped ? 'mt-0.5' : 'mt-1.5'} ${mine ? 'justify-end' : 'justify-start'}`}>
                    {/* Аватар автора — на последнем сообщении «пачки», как в группах */}
                    {!mine &&
                      (lastOfGroup ? (
                        <span
                          className="grid size-6 shrink-0 place-items-center rounded-full text-[10px] font-black"
                          style={{ background: `${color}26`, color }}
                        >
                          {m.nick.slice(0, 1).toUpperCase()}
                        </span>
                      ) : (
                        <span className="w-6 shrink-0" />
                      ))}

                    {sticker ? (
                      <div className="flex flex-col">
                        {!mine && !grouped && (
                          <p className="mb-0.5 px-1 text-[11px] font-bold" style={{ color }}>
                            {m.nick}
                          </p>
                        )}
                        <div className="pop-in">
                          <Sticker id={sticker} size={92} />
                        </div>
                        <span className={`mt-0.5 text-[10px] text-white/35 ${mine ? 'pr-1 text-right' : 'pl-1'}`}>
                          {clock(m.ts)}
                        </span>
                      </div>
                    ) : (
                      <div
                        className={`relative max-w-[82%] px-3 py-1.5 ${
                          mine
                            ? 'rounded-2xl rounded-br-[6px] bg-[var(--accent)]/22 text-white'
                            : 'rounded-2xl rounded-bl-[6px] border border-white/8 bg-white/[0.07] text-white/95'
                        }`}
                      >
                        {!mine && !grouped && (
                          <p className="mb-0.5 text-[11.5px] leading-tight font-bold" style={{ color }}>
                            {m.nick}
                          </p>
                        )}
                        <p className="pr-12 text-[13.5px] leading-snug break-words whitespace-pre-wrap">{m.text}</p>
                        <span className="absolute right-2.5 bottom-1 text-[9.5px] tabular-nums text-white/40">
                          {clock(m.ts)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Стрелка «вниз», когда лента отлистана вверх */}
        {showJump && (
          <button
            type="button"
            onClick={jumpToBottom}
            aria-label="Вниз"
            className="pop-in panel panel-float absolute right-3 bottom-3 grid size-9 place-items-center rounded-full text-white/80"
          >
            <HugeiconsIcon icon={ArrowDown01Icon} size={18} />
          </button>
        )}
      </div>

      {/* ── Стикеры ─────────────────────────────────────────────────────── */}
      {showStickers && (
        <div className="pop-in panel shrink-0 rounded-[22px] p-2.5">
          <StickerPicker onPick={sendSticker} />
        </div>
      )}

      {/* ── Строка ввода — как в мессенджере ────────────────────────────── */}
      <div className="panel panel-float flex shrink-0 items-end gap-1 rounded-full p-1.5 shadow-[0_10px_34px_rgba(0,0,0,0.45)]">
        <button
          type="button"
          onClick={() => setShowStickers((v) => !v)}
          aria-label="Стикеры"
          className={`press grid size-10 shrink-0 place-items-center rounded-full transition-colors ${
            showStickers ? 'bg-[var(--glow)]/20 text-[var(--glow)]' : 'text-white/60'
          }`}
        >
          <HugeiconsIcon icon={showStickers ? Cancel01Icon : SmileIcon} size={22} />
        </button>

        {/* Обёртка min-w-0 flex-1: сам GlassInput — `shrink-0`, поэтому без неё
            он растягивается на всю ширину и выталкивает кнопку отправки за экран. */}
        <div className="min-w-0 flex-1">
          <GlassInput
            size="lg"
            className="w-full"
            placeholder="Сообщение"
            value={draft}
            onValueChange={(v) => setDraft(v)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                send()
              }
            }}
          />
        </div>

        <button
          type="button"
          onClick={send}
          disabled={!draft.trim()}
          aria-label="Отправить"
          className="press grid size-11 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-black disabled:opacity-40"
        >
          <HugeiconsIcon icon={ArrowRight01Icon} size={22} />
        </button>
      </div>
    </div>
  )
}

export default Chat
