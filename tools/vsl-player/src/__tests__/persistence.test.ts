import { describe, it, expect, beforeEach, vi } from 'vitest'
import { PersistenceService } from '../services/persistence'

describe('PersistenceService', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('returns null for fresh user', () => {
    const svc = new PersistenceService('test', 30)
    expect(svc.load('https://example.com/video.mp4')).toBeNull()
  })

  it('saves and loads a session', () => {
    const svc = new PersistenceService('test', 30)
    const session = svc.initSession('https://example.com/video.mp4')
    session.currentTimeSeconds = 42

    const svc2 = new PersistenceService('test', 30)
    const loaded = svc2.load('https://example.com/video.mp4')
    expect(loaded).not.toBeNull()
    expect(loaded?.sessionId).toBe(session.sessionId)
  })

  it('increments returnCount on each load', () => {
    const svc = new PersistenceService('test', 30)
    svc.initSession('https://example.com/video.mp4')
    svc.update({ currentTimeSeconds: 10 })

    const svc2 = new PersistenceService('test', 30)
    const loaded = svc2.load('https://example.com/video.mp4')
    expect(loaded?.returnCount).toBe(1)
  })

  it('discards expired sessions', () => {
    const svc = new PersistenceService('test', 30)
    svc.initSession('https://example.com/video.mp4')

    // Force-expire by setting savedAt in the past
    const raw = JSON.parse(localStorage.getItem('vsl_test') ?? '{}') as Record<string, unknown>
    raw['savedAt'] = Date.now() - 31 * 24 * 60 * 60 * 1000
    localStorage.setItem('vsl_test', JSON.stringify(raw))

    const svc2 = new PersistenceService('test', 30)
    expect(svc2.load('https://example.com/video.mp4')).toBeNull()
  })

  it('discards session if videoUrl changes', () => {
    const svc = new PersistenceService('test', 30)
    svc.initSession('https://example.com/video1.mp4')

    const svc2 = new PersistenceService('test', 30)
    expect(svc2.load('https://example.com/video2.mp4')).toBeNull()
  })

  it('updates partial fields', () => {
    const svc = new PersistenceService('test', 30)
    svc.initSession('https://example.com/video.mp4')
    svc.update({ currentTimeSeconds: 99, hasReachedCheckout: true })

    const svc2 = new PersistenceService('test', 30)
    const loaded = svc2.load('https://example.com/video.mp4')
    expect(loaded?.currentTimeSeconds).toBe(99)
    expect(loaded?.hasReachedCheckout).toBe(true)
  })

  it('clears session', () => {
    const svc = new PersistenceService('test', 30)
    svc.initSession('https://example.com/video.mp4')
    svc.clear()

    const svc2 = new PersistenceService('test', 30)
    expect(svc2.load('https://example.com/video.mp4')).toBeNull()
  })
})

describe('PersistenceService - TTL edge cases', () => {
  it('accepts session exactly at TTL boundary', () => {
    const svc = new PersistenceService('ttltest', 1)
    svc.initSession('https://example.com/video.mp4')

    // Set savedAt to just within TTL
    const raw = JSON.parse(localStorage.getItem('vsl_ttltest') ?? '{}') as Record<string, unknown>
    raw['savedAt'] = Date.now() - 23 * 60 * 60 * 1000 // 23h ago, TTL is 24h
    localStorage.setItem('vsl_ttltest', JSON.stringify(raw))

    const svc2 = new PersistenceService('ttltest', 1)
    expect(svc2.load('https://example.com/video.mp4')).not.toBeNull()
  })
})

describe('PersistenceService - corrupt data', () => {
  it('returns null for non-JSON data', () => {
    localStorage.setItem('vsl_corrupt', 'not-json{{{{')
    const svc = new PersistenceService('corrupt', 30)
    expect(svc.load('https://example.com/video.mp4')).toBeNull()
  })

  it('migrates missing fields gracefully', () => {
    // Store a session with missing fields (old schema)
    localStorage.setItem('vsl_old', JSON.stringify({
      sessionId: 'abc',
      videoUrl: 'https://example.com/video.mp4',
      savedAt: Date.now(),
      // Missing many fields intentionally
    }))

    const svc = new PersistenceService('old', 30)
    const loaded = svc.load('https://example.com/video.mp4')
    expect(loaded).not.toBeNull()
    expect(loaded?.currentTimeSeconds).toBe(0)
    expect(loaded?.hasReachedCheckout).toBe(false)
    expect(loaded?.firedEvents).toEqual({})
  })
})

describe('PersistenceService - deduplication tracking', () => {
  it('persists firedEvents across instances', () => {
    const svc = new PersistenceService('dedup', 30)
    svc.initSession('https://example.com/video.mp4')
    svc.update({ firedEvents: { checkout_initiated: Date.now() } })

    const svc2 = new PersistenceService('dedup', 30)
    const loaded = svc2.load('https://example.com/video.mp4')
    expect(Object.keys(loaded?.firedEvents ?? {})).toContain('checkout_initiated')
  })
})

describe('PersistenceService - noSave mock', () => {
  it('handles localStorage quota exceeded without crashing', () => {
    const svc = new PersistenceService('quota', 30)
    svc.initSession('https://example.com/video.mp4')

    // Mock setItem to throw
    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new DOMException('QuotaExceededError')
    })

    // Should not throw
    expect(() => svc.update({ currentTimeSeconds: 50 })).not.toThrow()

    vi.restoreAllMocks()
  })
})
