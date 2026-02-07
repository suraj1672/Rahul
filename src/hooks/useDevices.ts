import { useEffect, useState } from 'react'
import { ref, onValue } from 'firebase/database'
import { db } from '@/lib/firebase'
import { DB_PATHS } from '@/lib/constants'

export type DeviceInfo = {
  id: string
  name?: string
  lastSeen?: number
}

export function useDevices() {
  const [devices, setDevices] = useState<DeviceInfo[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!db) {
      setDevices([])
      setLoading(false)
      return
    }
    const r = ref(db, DB_PATHS.devices())
    const unsub = onValue(r, (snap) => {
      const val = snap.val()
      if (!val) {
        setDevices([])
      } else {
        setDevices(
          Object.entries(val).map(([id, d]: [string, unknown]) => ({
            id,
            name: (d as { name?: string }).name ?? id,
            lastSeen: (d as { lastSeen?: number }).lastSeen,
          }))
        )
      }
      setLoading(false)
    })
    return () => unsub()
  }, [db])

  return { devices, loading }
}
