import { describe, it, expect } from 'vitest'
import { formatTime, findIntervalMessage, findStage, calcPercentage } from '../utils/time'
import type { PauseMessage, VSLStage } from '../config/schema'

describe('formatTime', () => {
  it('formats seconds under 1 hour', () => {
    expect(formatTime(0)).toBe('00:00')
    expect(formatTime(65)).toBe('01:05')
    expect(formatTime(3599)).toBe('59:59')
  })

  it('formats seconds over 1 hour', () => {
    expect(formatTime(3600)).toBe('1:00:00')
    expect(formatTime(3661)).toBe('1:01:01')
  })
})

describe('findIntervalMessage', () => {
  const messages: PauseMessage[] = [
    { fromSeconds: 0,   toSeconds: 120,  text: 'Intro message' },
    { fromSeconds: 120, toSeconds: 300,  text: 'Pain message'  },
    { fromSeconds: 300, toSeconds: 9999, text: 'Offer message' },
  ]

  it('returns correct message for each interval', () => {
    expect(findIntervalMessage(0,   messages)?.text).toBe('Intro message')
    expect(findIntervalMessage(60,  messages)?.text).toBe('Intro message')
    expect(findIntervalMessage(119, messages)?.text).toBe('Intro message')
    expect(findIntervalMessage(120, messages)?.text).toBe('Pain message')
    expect(findIntervalMessage(299, messages)?.text).toBe('Pain message')
    expect(findIntervalMessage(300, messages)?.text).toBe('Offer message')
  })

  it('returns last message as fallback when no interval matches', () => {
    const result = findIntervalMessage(99999, messages)
    expect(result?.text).toBe('Offer message')
  })

  it('returns null for empty list', () => {
    expect(findIntervalMessage(50, [])).toBeNull()
  })
})

describe('findStage', () => {
  const stages: VSLStage[] = [
    { id: 'intro', label: 'Intro', fromSeconds: 0,   toSeconds: 120  },
    { id: 'pain',  label: 'Pain',  fromSeconds: 120, toSeconds: 300  },
    { id: 'offer', label: 'Offer', fromSeconds: 300, toSeconds: 9999 },
  ]

  it('identifies stage by time', () => {
    expect(findStage(0,   stages)?.id).toBe('intro')
    expect(findStage(119, stages)?.id).toBe('intro')
    expect(findStage(120, stages)?.id).toBe('pain')
    expect(findStage(300, stages)?.id).toBe('offer')
  })

  it('returns null when out of all stages', () => {
    expect(findStage(-1, stages)).toBeNull()
  })
})

describe('calcPercentage', () => {
  it('calculates correct percentage', () => {
    expect(calcPercentage(0,   100)).toBe(0)
    expect(calcPercentage(50,  100)).toBe(50)
    expect(calcPercentage(100, 100)).toBe(100)
    expect(calcPercentage(110, 100)).toBe(100)
  })

  it('returns 0 for zero duration', () => {
    expect(calcPercentage(50, 0)).toBe(0)
  })
})
