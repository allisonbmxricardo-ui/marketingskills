import { useRef, useEffect, useCallback } from 'react'
import { PersistenceService } from '../services/persistence'
import type { LeadSession } from '../state/types'

export function usePersistence(
  storageKey: string,
  ttlDays: number,
  saveIntervalSeconds: number,
  videoUrl: string,
  onSessionLoaded: (session: LeadSession | null) => void,
): {
  updateSession: (partial: Partial<LeadSession>) => void
  initSession: () => LeadSession
  clearSession: () => void
} {
  const svcRef = useRef<PersistenceService | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  if (!svcRef.current) {
    svcRef.current = new PersistenceService(storageKey, ttlDays)
  }

  // Load on mount
  useEffect(() => {
    const svc = svcRef.current!
    const session = svc.load(videoUrl)
    onSessionLoaded(session)

    // Periodic save
    timerRef.current = setInterval(() => {
      svc.flush()
    }, saveIntervalSeconds * 1000)

    // Flush on unload
    const onUnload = () => svc.flush()
    window.addEventListener('beforeunload', onUnload)
    window.addEventListener('pagehide', onUnload)

    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      window.removeEventListener('beforeunload', onUnload)
      window.removeEventListener('pagehide', onUnload)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const updateSession = useCallback((partial: Partial<LeadSession>) => {
    svcRef.current?.update(partial)
  }, [])

  const initSession = useCallback((): LeadSession => {
    return svcRef.current!.initSession(videoUrl)
  }, [videoUrl])

  const clearSession = useCallback(() => {
    svcRef.current?.clear()
  }, [])

  return { updateSession, initSession, clearSession }
}
