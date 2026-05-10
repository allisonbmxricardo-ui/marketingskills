import { describe, it, expect } from 'vitest'
import { DeduplicationService } from '../services/deduplication'
import type { LeadSession } from '../state/types'

function makeSession(firedEvents: Record<string, number> = {}): LeadSession {
  return {
    schemaVersion: 1,
    sessionId: 'test',
    videoUrl: 'https://example.com/video.mp4',
    savedAt: Date.now(),
    currentTimeSeconds: 0,
    percentageWatched: 0,
    highWaterMarkSeconds: 0,
    hasReachedCheckout: false,
    hasInitiatedCheckout: false,
    hasPurchased: false,
    checkoutOpenedAt: null,
    checkoutAbandonedAt: null,
    firedEvents,
    returnCount: 0,
    lastVisitAt: Date.now(),
  }
}

describe('DeduplicationService', () => {
  it('allows non-deduplicated events always', () => {
    const svc = new DeduplicationService(makeSession(), ['checkout_initiated'])
    expect(svc.shouldFire('vsl_stage_changed')).toBe(true)
    svc.markFired('vsl_stage_changed')
    expect(svc.shouldFire('vsl_stage_changed')).toBe(true)
  })

  it('blocks deduplicated events after first fire', () => {
    const svc = new DeduplicationService(makeSession(), ['checkout_initiated'])
    expect(svc.shouldFire('checkout_initiated')).toBe(true)
    svc.markFired('checkout_initiated')
    expect(svc.shouldFire('checkout_initiated')).toBe(false)
  })

  it('blocks events that were already fired in previous session', () => {
    const session = makeSession({ checkout_initiated: Date.now() - 1000 })
    const svc = new DeduplicationService(session, ['checkout_initiated'])
    expect(svc.shouldFire('checkout_initiated')).toBe(false)
  })

  it('reset allows re-firing specific events', () => {
    const svc = new DeduplicationService(makeSession(), ['checkout_initiated'])
    svc.markFired('checkout_initiated')
    expect(svc.shouldFire('checkout_initiated')).toBe(false)
    svc.reset(['checkout_initiated'])
    expect(svc.shouldFire('checkout_initiated')).toBe(true)
  })

  it('reset without args clears all deduplicated events', () => {
    const svc = new DeduplicationService(makeSession(), ['checkout_initiated', 'purchase_completed'])
    svc.markFired('checkout_initiated')
    svc.markFired('purchase_completed')
    svc.reset()
    expect(svc.shouldFire('checkout_initiated')).toBe(true)
    expect(svc.shouldFire('purchase_completed')).toBe(true)
  })

  it('getFiredEvents returns a copy', () => {
    const svc = new DeduplicationService(makeSession(), ['checkout_initiated'])
    svc.markFired('checkout_initiated')
    const events = svc.getFiredEvents()
    expect(Object.keys(events)).toContain('checkout_initiated')
  })
})
