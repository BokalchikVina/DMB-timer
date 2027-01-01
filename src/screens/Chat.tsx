import { HugeiconsIcon } from '@hugeicons/react'
import {
  ArrowRight01Icon,
  BubbleChatIcon,
  Cancel01Icon,
  CheckmarkCircle01Icon,
  Edit02Icon,
  SmileIcon,
  UserCircleIcon,
} from '@hugeicons/core-free-icons'
import { useEffect, useRef, useState } from 'react'

import { GlassButton } from '@/components/liquid-glass'
import { GlassInput } from '@/components/liquid-glass/glass-input'
import { Sticker, StickerPicker, parseSticker, stickerCode, type StickerId } from '@/components/Stickers'
import { Chip, SectionTitle } from '@/components/bits'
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

const STATUS: Record<ChatStatus, { label: string; color: string }> = {
  connecting: { label: 'соединяемся…', color: '#f59e0b' },
  online: { label: 'на связи', color: '#34d399' },
  offline: { label: 'нет связи', color: '#94a3b8' },
}

const clock = (ts: number) =>
  new Date(ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })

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

  const handleRef = useRef<ChatHandle | null>(null)
  const seen = useRef<Set<string>>(new Set())
  const bottomRef = useRef<HTMLDivElement | null>(null)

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

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [messages])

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
  }

  const sendSticker = (id: StickerId) => {
    commit(stickerCode(id))
    setShowStickers(false)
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

  const st = STATUS[status]

  return (
    <div className="flex flex-col gap-4">
      <div className="rise">
        <SectionTitle
          action={
            <Chip className={status === 'online' ? 'border-[var(--glow)]/40 text-[var(--glow)]' : 'border-white/12'}>
              <span className="pulse-dot size-1.5 rounded-full" style={{ background: st.color }} />
              {st.label}
            </Chip>
          }
        >
          Чат сослуживцев
        </SectionTitle>

        {/* Пул по родам войск */}
        <div className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1">
          {CHAT_POOLS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => {
                setPool(p.key)
                seen.current.clear()
                setMessages([])
              }}
              className={`shrink-0 snap-start rounded-full border px-3.5 py-2 text-[12.5px] font-semibold transition-colors ${
                pool === p.key
                  ? 'border-[var(--glow)]/60 bg-[var(--glow)]/12 text-white'
                  : 'border-white/12 bg-white/[0.05] text-white/65'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Позывной */}
      <div className="rise panel rounded-[24px] p-3" style={{ '--d': '0.05s' } as never}>
        {!editingNick ? (
          <div className="flex items-center gap-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/6 text-[var(--glow)]">
              <HugeiconsIcon icon={UserCircleIcon} size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] uppercase tracking-wider text-white/40">Твой позывной</p>
              <p className="truncate text-[13.5px] font-semibold text-white/90">{nick}</p>
            </div>
            <GlassButton
              size="sm"
              icon={<HugeiconsIcon icon={Edit02Icon} />}
              onClick={() => {
                setNickDraft(nick)
                setEditingNick(true)
              }}
            >
              Сменить
            </GlassButton>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <GlassInput
              size="md"
              className="w-full"
              placeholder="Позывной"
              value={nickDraft}
              onValueChange={(v) => setNickDraft(v)}
              start={<HugeiconsIcon icon={UserCircleIcon} />}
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
      </div>

      {/* Сообщения */}
      <div className="rise panel flex flex-col rounded-[26px] p-3" style={{ '--d': '0.1s' } as never}>
        <div className="chat-scroll flex h-[46vh] flex-col gap-2 overflow-y-auto pr-1 pb-14">
          {messages.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
              <div className="float-y grid size-12 place-items-center rounded-2xl bg-white/5 text-[var(--glow)]">
                <HugeiconsIcon icon={BubbleChatIcon} size={22} />
              </div>
              <p className="font-display text-[15px] font-bold text-white">Тишина в эфире</p>
              <p className="max-w-[30ch] text-[12.5px] leading-snug text-white/50">
                Пусто, пока никто не пишет. Историю никто не хранит — сообщения живут, пока открыт чат.
              </p>
            </div>
          ) : (
            messages.map((m) => {
              const mine = m.uid === me
              const sticker = parseSticker(m.text)
              return (
                <div key={m.id} className={`bubble-in flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                  {sticker ? (
                    <div className="flex flex-col">
                      {!mine && (
                        <p className="mb-0.5 px-1 text-[11px] font-bold text-[var(--glow)]">{m.nick}</p>
                      )}
                      <div className="pop-in">
                        <Sticker id={sticker} size={92} />
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`max-w-[82%] rounded-2xl px-3.5 py-2 ${
                        mine
                          ? 'bg-[var(--accent)]/18 text-white'
                          : 'border border-white/10 bg-white/[0.05] text-white/90'
                      }`}
                    >
                      {!mine && (
                        <p className="mb-0.5 text-[11px] font-bold text-[var(--glow)]">{m.nick}</p>
                      )}
                      <p className="whitespace-pre-wrap break-words text-[13.5px] leading-snug">{m.text}</p>
                    </div>
                  )}
                  <span className="mt-0.5 px-1 text-[10px] text-white/35">{clock(m.ts)}</span>
                </div>
              )
            })
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Стикеры */}
      {showStickers && (
        <div className="pop-in panel rounded-[24px] p-3">
          <StickerPicker onPick={sendSticker} />
        </div>
      )}

      {/* Ввод — строка сообщения как в Telegram */}
      <div
        className="rise panel panel-float sticky bottom-[var(--dock)] z-20 flex items-end gap-1.5 rounded-[26px] p-1.5 shadow-[0_10px_34px_rgba(0,0,0,0.45)]"
        style={{ '--d': '0.15s' } as never}
      >
        <button
          type="button"
          onClick={() => setShowStickers((v) => !v)}
          aria-label="Стикеры"
          className={`grid size-11 shrink-0 place-items-center rounded-full transition-colors ${
            showStickers ? 'bg-[var(--glow)]/20 text-[var(--glow)]' : 'text-white/60 active:text-white'
          }`}
        >
          <HugeiconsIcon icon={showStickers ? Cancel01Icon : SmileIcon} size={22} />
        </button>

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

        <button
          type="button"
          onClick={send}
          disabled={!draft.trim()}
          aria-label="Отправить"
          className="grid size-12 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-black transition-transform active:scale-90 disabled:opacity-40"
        >
          <HugeiconsIcon icon={ArrowRight01Icon} size={22} />
        </button>
      </div>

      <p className="px-1 text-[11px] leading-snug text-white/35">
        Общение анонимное и общее. Публичного брокера никто не модерирует — не пиши личные данные и всё, что не стоит
        говорить вслух.
      </p>

      <div className="h-2" />
    </div>
  )
}

export default Chat
