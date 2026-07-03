import { useRef, useCallback } from 'react'
import { TrackingService } from '../services/tracking'
import { DeduplicationService } from '../services/deduplication'
import type { VSLConfig } from '../config/schema'
import type { LeadSession } from '../state/types'

export function useTracking(config: VSLConfig, session: LeadSession) {
  const svcRef = useRef<TrackingService | null>(null)
  const dedupRef = useRef<DeduplicationService | null>(null)

  if (!dedupRef.current) {
    dedupRef.current = new DeduplicationService(session, config.tracking.deduplication.events)
  }
  if (!svcRef.current) {
    svcRef.current = new TrackingService(config.tracking.adapters, dedupRef.current)
  }

  const fire = useCallback((eventName: string, properties?: Record<string, unknown>) => {
    svcRef.current?.fire(eventName, properties)
  }, [])

  const resetDedup = useCallback((events?: string[]) => {
    dedupRef.current?.reset(events)
  }, [])

  const getFiredEvents = useCallback((): Record<string, number> => {
    return dedupRef.current?.getFiredEvents() ?? {}
  }, [])

  return { fire, resetDedup, getFiredEvents }
}
