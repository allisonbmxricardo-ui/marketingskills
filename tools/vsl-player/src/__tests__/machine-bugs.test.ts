import { describe, it, expect, vi } from 'vitest'
import { createActor } from 'xstate'
import { createPlayerMachine } from '../state/machine'
import type { LeadSession } from '../state/types'

function makeMachine(triggerSeconds = 100) {
  const onCheckoutOpen = vi.fn()
  const onCheckoutAbandoned = vi.fn()
  const onPurchaseComplete = vi.fn()
  const onSessionUpdate = vi.fn()

  const machine = createPlayerMachine(
    triggerSeconds,
    false,
    onCheckoutOpen,
    onCheckoutAbandoned,
    onPurchaseComplete,
    onSessionUpdate,
  )

  return { machine, onCheckoutOpen, onSessionUpdate }
}

function makeSession(partial: Partial<LeadSession> = {}): LeadSession {
  return {
    schemaVersion: 1,
    sessionId: 'test',
    videoUrl: 'https://example.com/v.mp4',
    savedAt: Date.now(),
    currentTimeSeconds: 0,
    percentageWatched: 0,
    highWaterMarkSeconds: 0,
    hasReachedCheckout: false,
    hasInitiatedCheckout: false,
    hasPurchased: false,
    checkoutOpenedAt: null,
    checkoutAbandonedAt: null,
    firedEvents: {},
    returnCount: 0,
    lastVisitAt: Date.now(),
    ...partial,
  }
}

/** Boot as fresh visitor → FRESH_VISITOR state (null session in context) */
function bootFresh(actor: ReturnType<typeof createActor>) {
  actor.send({ type: 'SESSION_LOADED', session: null })
  // FSM is now in FRESH_VISITOR; context.session = null (guards use ?? defaults)
}

/** Boot as return visitor → OPTIONS_MODAL state */
function bootReturn(actor: ReturnType<typeof createActor>, partial: Partial<LeadSession> = {}) {
  actor.send({ type: 'SESSION_LOADED', session: makeSession(partial) })
  // FSM is now in RETURN_VISITOR → OPTIONS_MODAL
}

// ── Bug 2: seekBlocked resets correctly ────────────────────────────────────

describe('seekBlocked resets', () => {
  it('resets to false after reaching checkout via TICK', () => {
    const { machine } = makeMachine(100)
    const actor = createActor(machine)
    actor.start()

    bootFresh(actor)
    actor.send({ type: 'AUTOPLAY_ALLOWED' })
    expect(actor.getSnapshot().value).toBe('PLAYING')

    // Attempt a blocked seek (targetTime beyond hwm=0 and threshold=100)
    actor.send({ type: 'SEEK_ATTEMPT', targetTime: 150 })
    expect(actor.getSnapshot().context.seekBlocked).toBe(true)

    // Reach checkout via TICK — openCheckout action fires, seekBlocked must reset
    actor.send({ type: 'TICK', currentTime: 100, duration: 200 })
    expect(actor.getSnapshot().value).toBe('CHECKOUT_OPEN')
    expect(actor.getSnapshot().context.seekBlocked).toBe(false)
  })

  it('resets to false after RESTART', () => {
    const { machine } = makeMachine(100)
    const actor = createActor(machine)
    actor.start()

    bootReturn(actor, { currentTimeSeconds: 50, highWaterMarkSeconds: 50 })
    expect(actor.getSnapshot().value).toBe('OPTIONS_MODAL')

    actor.send({ type: 'RESTART' })

    expect(actor.getSnapshot().context.seekBlocked).toBe(false)
    expect(actor.getSnapshot().context.currentTime).toBe(0)
    expect(actor.getSnapshot().context.session?.highWaterMarkSeconds).toBe(0)
  })

  it('resets to false after GOTO_CHECKOUT', () => {
    const { machine } = makeMachine(100)
    const actor = createActor(machine)
    actor.start()

    bootReturn(actor, { hasReachedCheckout: true, hasInitiatedCheckout: true })
    expect(actor.getSnapshot().value).toBe('OPTIONS_MODAL')

    actor.send({ type: 'GOTO_CHECKOUT' })

    expect(actor.getSnapshot().value).toBe('CHECKOUT_OPEN')
    expect(actor.getSnapshot().context.seekBlocked).toBe(false)
  })

  it('allows a seek within hwm (non-blocked) and stays false', () => {
    const { machine } = makeMachine(100)
    const actor = createActor(machine)
    actor.start()

    bootFresh(actor)
    actor.send({ type: 'AUTOPLAY_ALLOWED' })

    // Advance hwm via TICK
    actor.send({ type: 'TICK', currentTime: 50, duration: 200 })

    // Seek within hwm — should not block
    actor.send({ type: 'SEEK_ATTEMPT', targetTime: 30 })
    expect(actor.getSnapshot().context.seekBlocked).toBe(false)
  })
})

// ── Bug 3: CHECKOUT_THRESHOLD_REACHED handled ──────────────────────────────

describe('CHECKOUT_THRESHOLD_REACHED event', () => {
  it('transitions from PLAYING to CHECKOUT_OPEN', () => {
    const { machine, onCheckoutOpen } = makeMachine(100)
    const actor = createActor(machine)
    actor.start()

    bootFresh(actor)
    actor.send({ type: 'AUTOPLAY_ALLOWED' })
    expect(actor.getSnapshot().value).toBe('PLAYING')

    actor.send({ type: 'CHECKOUT_THRESHOLD_REACHED' })
    expect(actor.getSnapshot().value).toBe('CHECKOUT_OPEN')
    expect(onCheckoutOpen).toHaveBeenCalledTimes(1)
  })

  it('transitions from PAUSED to CHECKOUT_OPEN', () => {
    const { machine, onCheckoutOpen } = makeMachine(100)
    const actor = createActor(machine)
    actor.start()

    bootFresh(actor)
    actor.send({ type: 'AUTOPLAY_ALLOWED' })
    actor.send({ type: 'PAUSE' })
    expect(actor.getSnapshot().value).toBe('PAUSED')

    actor.send({ type: 'CHECKOUT_THRESHOLD_REACHED' })
    expect(actor.getSnapshot().value).toBe('CHECKOUT_OPEN')
    expect(onCheckoutOpen).toHaveBeenCalledTimes(1)
  })
})

// ── Bug 6: VIDEO_ENDED goes to CHECKOUT_TRIGGERED ─────────────────────────

describe('VIDEO_ENDED transitions', () => {
  it('transitions from PLAYING to CHECKOUT_OPEN when video ends', () => {
    const { machine, onCheckoutOpen } = makeMachine(100)
    const actor = createActor(machine)
    actor.start()

    bootFresh(actor)
    actor.send({ type: 'AUTOPLAY_ALLOWED' })
    expect(actor.getSnapshot().value).toBe('PLAYING')

    actor.send({ type: 'VIDEO_ENDED' })
    expect(actor.getSnapshot().value).toBe('CHECKOUT_OPEN')
    expect(onCheckoutOpen).toHaveBeenCalledTimes(1)
  })

  it('transitions from MUTED_AUTOPLAY to CHECKOUT_OPEN when video ends', () => {
    const { machine, onCheckoutOpen } = makeMachine(100)
    const actor = createActor(machine)
    actor.start()

    bootFresh(actor)
    actor.send({ type: 'AUTOPLAY_BLOCKED' })
    expect(actor.getSnapshot().value).toBe('MUTED_AUTOPLAY')

    actor.send({ type: 'VIDEO_ENDED' })
    expect(actor.getSnapshot().value).toBe('CHECKOUT_OPEN')
    expect(onCheckoutOpen).toHaveBeenCalledTimes(1)
  })
})
