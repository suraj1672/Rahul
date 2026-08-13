import React, { createContext, useContext, useCallback, useState } from 'react'
import type { BaselineMetrics } from '@/lib/constants'

const STORAGE_KEY = 'neurocalm_user'
const LOCAL_ID_KEY = 'neurocalm_local_id'
const ONBOARDING_KEY = 'neurocalm_onboarding'
const BASELINE_KEY = 'neurocalm_baseline'
const DEVICE_KEY = 'neurocalm_device_id'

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

function getBaseline(): BaselineMetrics | null {
  try {
    const raw = localStorage.getItem(BASELINE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as BaselineMetrics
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
  setUserInfo: (info: { name: string; email: string; age: string; reason: string }) => void
  updateProfile: (info: Partial<{ name: string; email: string; age: string; reason: string }>) => void
  clearUser: () => void
  localId: string | null
  onboarding: OnboardingState
  setDeviceConnected: (v: boolean) => void
  setBaselineDone: (v: boolean) => void
  baseline: BaselineMetrics | null
  saveBaseline: (metrics: BaselineMetrics) => void
  selectedDeviceId: string
  setSelectedDeviceId: (id: string) => void
}

const UserContext = createContext<UserContextValue | null>(null)

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserInfo | null>(() => getStored())
  const [localId] = useState(() => getOrCreateLocalId())
  const [onboarding, setOnboardingState] = useState<OnboardingState>(() => getOnboarding())
  const [baseline, setBaseline] = useState<BaselineMetrics | null>(() => getBaseline())
  const [selectedDeviceId, setSelectedDeviceIdState] = useState(
    () => localStorage.getItem(DEVICE_KEY) ?? ''
  )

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

  const updateProfile = useCallback((info: Partial<{ name: string; email: string; age: string; reason: string }>) => {
    setUser((prev) => {
      if (!prev) return prev
      const next: UserInfo = {
        ...prev,
        name: info.name?.trim() ?? prev.name,
        email: info.email?.trim() ?? prev.email,
        age: info.age?.trim() ?? prev.age,
        reason: info.reason?.trim() ?? prev.reason,
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  const clearUser = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem(ONBOARDING_KEY)
    localStorage.removeItem(BASELINE_KEY)
    localStorage.removeItem(DEVICE_KEY)
    setUser(null)
    setOnboardingState({ deviceConnected: false, baselineDone: false })
    setBaseline(null)
    setSelectedDeviceIdState('')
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

  const saveBaseline = useCallback((metrics: BaselineMetrics) => {
    localStorage.setItem(BASELINE_KEY, JSON.stringify(metrics))
    setBaseline(metrics)
    const next = { ...getOnboarding(), baselineDone: true }
    setOnboarding(next)
    setOnboardingState(next)
  }, [])

  const setSelectedDeviceId = useCallback((id: string) => {
    localStorage.setItem(DEVICE_KEY, id)
    setSelectedDeviceIdState(id)
  }, [])

  return (
    <UserContext.Provider
      value={{
        user,
        setUserInfo,
        updateProfile,
        clearUser,
        localId,
        onboarding,
        setDeviceConnected,
        setBaselineDone,
        baseline,
        saveBaseline,
        selectedDeviceId,
        setSelectedDeviceId,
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
