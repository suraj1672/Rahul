import React, { createContext, useContext, useCallback, useState, useEffect } from 'react'

const STORAGE_KEY = 'neurocalm_user'
const LOCAL_ID_KEY = 'neurocalm_local_id'

export type UserInfo = {
  name: string
  age: string
  goal?: string
  localId: string
}

function getStored(): UserInfo | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as UserInfo
    if (!data.name?.trim()) return null
    return data
  } catch {
    return null
  }
}

function getOrCreateLocalId(): string {
  let id = localStorage.getItem(LOCAL_ID_KEY)
  if (!id) {
    id = 'local_' + Math.random().toString(36).slice(2) + Date.now().toString(36)
    localStorage.setItem(LOCAL_ID_KEY, id)
  }
  return id
}

type UserContextValue = {
  user: UserInfo | null
  setUserInfo: (info: { name: string; age: string; goal?: string }) => void
  clearUser: () => void
  localId: string | null
}

const UserContext = createContext<UserContextValue | null>(null)

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserInfo | null>(() => getStored())
  const [localId] = useState(() => getOrCreateLocalId())

  const setUserInfo = useCallback((info: { name: string; age: string; goal?: string }) => {
    const next: UserInfo = {
      name: info.name.trim(),
      age: info.age.trim(),
      goal: info.goal?.trim(),
      localId,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    setUser(next)
  }, [localId])

  const clearUser = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setUser(null)
  }, [])

  return (
    <UserContext.Provider value={{ user, setUserInfo, clearUser, localId }}>
      {children}
    </UserContext.Provider>
  )
}

export function useUser() {
  const ctx = useContext(UserContext)
  if (!ctx) throw new Error('useUser must be used within UserProvider')
  return ctx
}
