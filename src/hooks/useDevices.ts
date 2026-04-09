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
    let devicesFromNode: Record<string, DeviceInfo> = {}
    let devicesFromLive: Record<string, DeviceInfo> = {}

    const mergeAndSet = () => {
      const merged = new Map<string, DeviceInfo>()
      Object.values(devicesFromLive).forEach((d) => merged.set(d.id, d))
      Object.values(devicesFromNode).forEach((d) => merged.set(d.id, { ...merged.get(d.id), ...d }))

      const sorted = Array.from(merged.values()).sort((a, b) => {
        const an = Number(a.id)
        const bn = Number(b.id)
        const aIsNum = !Number.isNaN(an)
        const bIsNum = !Number.isNaN(bn)
        if (aIsNum && bIsNum) return an - bn
        if (aIsNum) return -1
        if (bIsNum) return 1
        return a.id.localeCompare(b.id)
      })
      setDevices(sorted)
      setLoading(false)
    }

    const unsubDevices = onValue(ref(db, DB_PATHS.devices()), (snap) => {
      const val = snap.val()
      devicesFromNode = {}
      if (val && typeof val === 'object') {
        for (const [id, d] of Object.entries(val as Record<string, unknown>)) {
          devicesFromNode[id] = {
            id,
            name: (d as { name?: string }).name ?? `NodeMCU ${id}`,
            lastSeen: (d as { lastSeen?: number }).lastSeen,
          }
        }
      }
      mergeAndSet()
    })

    // Auto-discover device IDs directly from live Firebase path (e.g. 1,2,3,4)
    const unsubLive = onValue(ref(db, DB_PATHS.eegLiveRoot()), (snap) => {
      const val = snap.val()
      devicesFromLive = {}
      if (val && typeof val === 'object') {
        for (const id of Object.keys(val as Record<string, unknown>)) {
          devicesFromLive[id] = {
            id,
            name: `NodeMCU ${id}`,
          }
        }
      }
      mergeAndSet()
    })

    return () => {
      unsubDevices()
      unsubLive()
    }
  }, [db])

  return { devices, loading }
}
