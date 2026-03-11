import React, { createContext, useContext, useCallback, useState } from 'react'

const STORAGE_KEY = 'neurocalm_user'
const LOCAL_ID_KEY = 'neurocalm_local_id'
const ONBOARDING_KEY = 'neurocalm_onboarding'

export type UserInfo = {
  name: string
  email: string
  age: string
  reason: string
  localId: string
}

export type OnboardingState = {
  deviceConnected: boolean
  baselineDone: boolean
}

function getStored(): UserInfo | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as UserInfo
    if (!data.name?.trim() || !data.reason) return null
    return {
      name: data.name,
      email: data.email ?? '',
      age: data.age ?? '',
      reason: data.reason,
      localId: data.localId ?? getOrCreateLocalId(),
    }
  } catch {
    return null
  }
}

function getOnboarding(): OnboardingState {
  try {
    const raw = localStorage.getItem(ONBOARDING_KEY)
    if (!raw) return { deviceConnected: false, baselineDone: false }
    return JSON.parse(raw) as OnboardingState
  } catch {
    return { deviceConnected: false, baselineDone: false }
  }
}

function setOnboarding(state: OnboardingState) {
  localStorage.setItem(ONBOARDING_KEY, JSON.stringify(state))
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
  setUserInfo: (info: { name: string; email: string; age: string; reason: string }) => void
  clearUser: () => void
  localId: string | null
  onboarding: OnboardingState
  setDeviceConnected: (v: boolean) => void
  setBaselineDone: (v: boolean) => void
}

const UserContext = createContext<UserContextValue | null>(null)

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserInfo | null>(() => getStored())
  const [localId] = useState(() => getOrCreateLocalId())
  const [onboarding, setOnboardingState] = useState<OnboardingState>(() => getOnboarding())

  const setUserInfo = useCallback((info: { name: string; email: string; age: string; reason: string }) => {
    const next: UserInfo = {
      name: info.name.trim(),
      email: info.email.trim(),
      age: info.age.trim(),
      reason: info.reason.trim(),
      localId,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    setUser(next)
  }, [localId])

  const clearUser = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem(ONBOARDING_KEY)
    setUser(null)
    setOnboardingState({ deviceConnected: false, baselineDone: false })
  }, [])

  const setDeviceConnected = useCallback((v: boolean) => {
    const next = { ...getOnboarding(), deviceConnected: v }
    setOnboarding(next)
    setOnboardingState(next)
  }, [])

  const setBaselineDone = useCallback((v: boolean) => {
    const next = { ...getOnboarding(), baselineDone: v }
    setOnboarding(next)
    setOnboardingState(next)
  }, [])

  return (
    <UserContext.Provider
      value={{
        user,
        setUserInfo,
        clearUser,
        localId,
        onboarding,
        setDeviceConnected,
        setBaselineDone,
      }}
    >
      {children}
    </UserContext.Provider>
  )
}

export function useUser() {
  const ctx = useContext(UserContext)
  if (!ctx) throw new Error('useUser must be used within UserProvider')
  return ctx
}
