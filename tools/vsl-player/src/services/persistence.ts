import { storageGet, storageSet, storageRemove } from '../utils/storage'
import { generateSessionId } from '../utils/browser'
import type { LeadSession } from '../state/types'

const SCHEMA_VERSION = 1

function createFreshSession(videoUrl: string): LeadSession {
  return {
    schemaVersion: SCHEMA_VERSION,
    sessionId: generateSessionId(),
    videoUrl,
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
  }
}

function migrate(raw: Record<string, unknown>): LeadSession {
  // v1 baseline — add fields if missing for forward compatibility
  return {
    schemaVersion: SCHEMA_VERSION,
    sessionId: typeof raw['sessionId'] === 'string' ? raw['sessionId'] : generateSessionId(),
    videoUrl: typeof raw['videoUrl'] === 'string' ? raw['videoUrl'] : '',
    savedAt: typeof raw['savedAt'] === 'number' ? raw['savedAt'] : Date.now(),
    currentTimeSeconds: typeof raw['currentTimeSeconds'] === 'number' ? raw['currentTimeSeconds'] : 0,
    percentageWatched: typeof raw['percentageWatched'] === 'number' ? raw['percentageWatched'] : 0,
    highWaterMarkSeconds: typeof raw['highWaterMarkSeconds'] === 'number' ? raw['highWaterMarkSeconds'] : 0,
    hasReachedCheckout: typeof raw['hasReachedCheckout'] === 'boolean' ? raw['hasReachedCheckout'] : false,
    hasInitiatedCheckout: typeof raw['hasInitiatedCheckout'] === 'boolean' ? raw['hasInitiatedCheckout'] : false,
    hasPurchased: typeof raw['hasPurchased'] === 'boolean' ? raw['hasPurchased'] : false,
    checkoutOpenedAt: typeof raw['checkoutOpenedAt'] === 'number' ? raw['checkoutOpenedAt'] : null,
    checkoutAbandonedAt: typeof raw['checkoutAbandonedAt'] === 'number' ? raw['checkoutAbandonedAt'] : null,
    firedEvents: (raw['firedEvents'] && typeof raw['firedEvents'] === 'object' && !Array.isArray(raw['firedEvents']))
      ? raw['firedEvents'] as Record<string, number>
      : {},
    returnCount: typeof raw['returnCount'] === 'number' ? raw['returnCount'] : 0,
    lastVisitAt: typeof raw['lastVisitAt'] === 'number' ? raw['lastVisitAt'] : Date.now(),
  }
}

export class PersistenceService {
  private storageKey: string
  private ttlMs: number
  private session: LeadSession | null = null

  constructor(storageKey: string, ttlDays: number) {
    this.storageKey = `vsl_${storageKey}`
    this.ttlMs = ttlDays * 24 * 60 * 60 * 1000
  }

  load(videoUrl: string): LeadSession | null {
    try {
      const raw = storageGet(this.storageKey)
      if (!raw) return null

      const parsed = JSON.parse(raw) as Record<string, unknown>

      // TTL check
      const savedAt = typeof parsed['savedAt'] === 'number' ? parsed['savedAt'] : 0
      if (Date.now() - savedAt > this.ttlMs) {
        this.clear()
        return null
      }

      // Fingerprint check — different video resets session
      if (typeof parsed['videoUrl'] === 'string' && parsed['videoUrl'] !== videoUrl) {
        this.clear()
        return null
      }

      const session = migrate(parsed)
      session.returnCount += 1
      session.lastVisitAt = Date.now()
      this.session = session
      return session
    } catch {
      return null
    }
  }

  save(session: LeadSession): void {
    this.session = { ...session, savedAt: Date.now() }
    try {
      storageSet(this.storageKey, JSON.stringify(this.session))
    } catch {
      // quota exceeded or other error — silently ignore
    }
  }

  update(partial: Partial<LeadSession>): void {
    if (!this.session) return
    this.session = { ...this.session, ...partial, savedAt: Date.now() }
    try {
      storageSet(this.storageKey, JSON.stringify(this.session))
    } catch {
      // ignore
    }
  }

  flush(partial?: Partial<LeadSession>): void {
    if (partial) this.update(partial)
    else if (this.session) this.save(this.session)
  }

  clear(): void {
    this.session = null
    storageRemove(this.storageKey)
  }

  getSession(): LeadSession | null {
    return this.session
  }

  initSession(videoUrl: string): LeadSession {
    const session = createFreshSession(videoUrl)
    this.session = session
    this.save(session)
    return session
  }
}
