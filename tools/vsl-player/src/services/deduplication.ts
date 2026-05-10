import type { LeadSession } from '../state/types'

export class DeduplicationService {
  private firedEvents: Record<string, number>
  private readonly deduplicatedEvents: Set<string>

  constructor(session: LeadSession, deduplicatedEvents: string[]) {
    this.firedEvents = { ...session.firedEvents }
    this.deduplicatedEvents = new Set(deduplicatedEvents)
  }

  shouldFire(eventName: string): boolean {
    if (!this.deduplicatedEvents.has(eventName)) return true
    return !(eventName in this.firedEvents)
  }

  markFired(eventName: string): void {
    if (!(eventName in this.firedEvents)) {
      this.firedEvents[eventName] = Date.now()
    }
  }

  reset(eventNames?: string[]): void {
    const targets = eventNames ?? [...this.deduplicatedEvents]
    for (const name of targets) {
      delete this.firedEvents[name]
    }
  }

  getFiredEvents(): Record<string, number> {
    return { ...this.firedEvents }
  }
}
