import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import {
  defaultState,
  loadState,
  saveState,
  themeById,
  uid,
  type AlbumPhoto,
  type AppState,
  type DmbEvent,
  type Soldier,
} from '@/lib/dmb'

type Store = {
  state: AppState
  soldier: Soldier | null
  addSoldier: (s: Omit<Soldier, 'id'>) => Soldier
  updateSoldier: (id: string, patch: Partial<Soldier>) => void
  removeSoldier: (id: string) => void
  setActive: (id: string) => void
  setTheme: (id: string) => void
  setEvening: (on: boolean, time?: string) => void
  addEvent: (title: string, date: string) => void
  removeEvent: (id: string) => void
  setBgPhoto: (dataUrl: string | null) => void
  addAlbumPhoto: (p: Omit<AlbumPhoto, 'id'> & { id?: string }) => AlbumPhoto
  removeAlbumPhoto: (id: string) => void
  setChatNick: (nick: string) => void
  /** Привязать/отвязать Telegram: @username без «@», либо null. */
  setTelegram: (username: string | null) => void
  reset: () => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState())

  // Считаем запуски приложения (для статистики «день за днём»).
  const counted = useRef(false)
  useEffect(() => {
    if (counted.current) return
    counted.current = true
    setState((s) => ({ ...s, launches: s.launches + 1 }))
  }, [])

  // Сохраняем при каждом изменении.
  useEffect(() => {
    saveState(state)
  }, [state])

  // Тема: переменные на <html>, чтобы aurora и стекло их подхватили.
  useEffect(() => {
    const t = themeById(state.themeId)
    const root = document.documentElement
    for (const [k, v] of Object.entries(t.vars)) root.style.setProperty(k, v)
  }, [state.themeId])

  const addSoldier: Store['addSoldier'] = useCallback((s) => {
    const soldier: Soldier = { ...s, id: uid('s') }
    setState((prev) => ({
      ...prev,
      soldiers: [...prev.soldiers, soldier],
      activeId: soldier.id,
    }))
    return soldier
  }, [])

  const updateSoldier: Store['updateSoldier'] = useCallback((id, patch) => {
    setState((prev) => ({
      ...prev,
      soldiers: prev.soldiers.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }))
  }, [])

  const removeSoldier: Store['removeSoldier'] = useCallback((id) => {
    setState((prev) => {
      const soldiers = prev.soldiers.filter((s) => s.id !== id)
      const activeId = prev.activeId === id ? (soldiers[0]?.id ?? null) : prev.activeId
      return { ...prev, soldiers, activeId }
    })
  }, [])

  const setActive: Store['setActive'] = useCallback((id) => {
    setState((prev) => ({ ...prev, activeId: id }))
  }, [])

  const setTheme: Store['setTheme'] = useCallback((id) => {
    setState((prev) => ({ ...prev, themeId: id }))
  }, [])

  const setEvening: Store['setEvening'] = useCallback((on, time) => {
    setState((prev) => ({ ...prev, eveningSummary: on, eveningTime: time ?? prev.eveningTime }))
  }, [])

  const addEvent: Store['addEvent'] = useCallback((title, date) => {
    const ev: DmbEvent = { id: uid('e'), title, date }
    setState((prev) => ({ ...prev, events: [...prev.events, ev] }))
  }, [])

  const removeEvent: Store['removeEvent'] = useCallback((id) => {
    setState((prev) => ({ ...prev, events: prev.events.filter((e) => e.id !== id) }))
  }, [])

  const setBgPhoto: Store['setBgPhoto'] = useCallback((dataUrl) => {
    setState((prev) => ({ ...prev, bgPhoto: dataUrl }))
  }, [])

  const addAlbumPhoto: Store['addAlbumPhoto'] = useCallback((p) => {
    const photo: AlbumPhoto = { ...p, id: p.id ?? uid('ph') }
    setState((prev) => ({ ...prev, album: [photo, ...prev.album] }))
    return photo
  }, [])

  const removeAlbumPhoto: Store['removeAlbumPhoto'] = useCallback((id) => {
    setState((prev) => ({ ...prev, album: prev.album.filter((p) => p.id !== id) }))
  }, [])

  const setChatNick: Store['setChatNick'] = useCallback((nick) => {
    setState((prev) => ({ ...prev, chatNick: nick }))
  }, [])

  const setTelegram: Store['setTelegram'] = useCallback((username) => {
    setState((prev) => ({ ...prev, telegram: username }))
  }, [])

  const reset: Store['reset'] = useCallback(() => {
    setState((prev) => ({ ...defaultState(), launches: prev.launches }))
  }, [])

  const soldier = useMemo(
    () => state.soldiers.find((s) => s.id === state.activeId) ?? state.soldiers[0] ?? null,
    [state.soldiers, state.activeId],
  )

  const value: Store = useMemo(
    () => ({
      state,
      soldier,
      addSoldier,
      updateSoldier,
      removeSoldier,
      setActive,
      setTheme,
      setEvening,
      addEvent,
      removeEvent,
      setBgPhoto,
      addAlbumPhoto,
      removeAlbumPhoto,
      setChatNick,
      setTelegram,
      reset,
    }),
    [
      state,
      soldier,
      addSoldier,
      updateSoldier,
      removeSoldier,
      setActive,
      setTheme,
      setEvening,
      addEvent,
      removeEvent,
      setBgPhoto,
      addAlbumPhoto,
      removeAlbumPhoto,
      setChatNick,
      setTelegram,
      reset,
    ],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore must be used inside <StoreProvider>')
  return v
}

/** Тикающие «сейчас», с шагом по умолчанию 1 секунда. */
export function useNow(stepMs = 1000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), stepMs)
    return () => window.clearInterval(id)
  }, [stepMs])
  return now
}
