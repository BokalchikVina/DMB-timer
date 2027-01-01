// Анонимный чат сослуживцев поверх публичного MQTT-брокера. Никакого аккаунта:
// у устройства есть только случайный id, а сообщения живут в общем «пуле» рода войск.
//
// Важно: публичный брокер ничего не хранит — историю у себя держит только клиент,
// пока открыт экран чата. Это условие анонимности без своего сервера.

import { connect, type MqttClient } from 'mqtt'

import { BRANCHES, branchKey } from '@/lib/dmb'

/** Публичный брокер с поддержкой WSS. */
const BROKER = 'wss://broker.emqx.io:8084/mqtt'
const TOPIC_ROOT = 'dmb-timer/chat/v1'

export type ChatMessage = {
  id: string
  /** Анонимный id устройства-автора (чтобы отличать свои сообщения). */
  uid: string
  nick: string
  text: string
  ts: number
}

export type ChatStatus = 'connecting' | 'online' | 'offline'

export type ChatHandle = {
  /** Отправляет сообщение и возвращает его же (для мгновенного показа у себя). */
  send: (text: string) => ChatMessage | null
  close: () => void
}

/** Стабильный анонимный id этого устройства. */
export function myChatUid(): string {
  let id = localStorage.getItem('dmb.chat.uid')
  if (!id) {
    id = `u${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`
    localStorage.setItem('dmb.chat.uid', id)
  }
  return id
}

/** Ник по умолчанию — позывной без личности. */
export function defaultNick(): string {
  const saved = localStorage.getItem('dmb.chat.nick')
  if (saved) return saved
  const n = `Боец-${Math.random().toString(36).slice(2, 5).toUpperCase()}`
  localStorage.setItem('dmb.chat.nick', n)
  return n
}

export function rememberNick(nick: string): void {
  localStorage.setItem('dmb.chat.nick', nick)
}

/** Список пулов: род войск → ключ топика. */
export const CHAT_POOLS = BRANCHES.map((b) => ({ label: b, key: branchKey(b) }))

export function openChat(
  poolKey: string,
  nick: string,
  onMessage: (m: ChatMessage) => void,
  onStatus: (s: ChatStatus) => void,
): ChatHandle {
  const topic = `${TOPIC_ROOT}/${poolKey}`
  const uid = myChatUid()

  const client: MqttClient = connect(BROKER, {
    clientId: `dmb_${uid}_${Math.random().toString(16).slice(2, 8)}`,
    clean: true,
    reconnectPeriod: 4000,
    connectTimeout: 12_000,
    keepalive: 30,
    protocolVersion: 4,
  })

  onStatus('connecting')

  client.on('connect', () => {
    onStatus('online')
    client.subscribe(topic, { qos: 0 })
  })
  client.on('reconnect', () => onStatus('connecting'))
  client.on('close', () => onStatus('offline'))
  client.on('error', () => onStatus('offline'))
  client.on('message', (_topic, payload) => {
    try {
      const m = JSON.parse(payload.toString()) as Partial<ChatMessage>
      if (!m || typeof m.text !== 'string' || typeof m.ts !== 'number') return
      onMessage({
        id: m.id ?? `${m.ts}_${Math.random().toString(36).slice(2, 6)}`,
        uid: m.uid ?? 'unknown',
        nick: m.nick ?? 'Аноним',
        text: m.text.slice(0, 500),
        ts: m.ts,
      })
    } catch {
      /* не JSON — игнорируем */
    }
  })

  return {
    send(text: string) {
      const clean = text.trim().slice(0, 500)
      if (!clean) return null
      const m: ChatMessage = {
        id: `${uid}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
        uid,
        nick,
        text: clean,
        ts: Date.now(),
      }
      client.publish(topic, JSON.stringify(m), { qos: 0 })
      // Брокер пришлёт копию и нам самим — на экране она отсеется по id.
      return m
    },
    close() {
      try {
        client.end(true)
      } catch {
        /* noop */
      }
    },
  }
}

export { myChatUid as chatUid }
