import { describe, it, expect, beforeEach } from 'vitest'
import { storageGet, storageSet, storageRemove } from '../utils/storage'

describe('storage utils', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('stores and retrieves values', () => {
    storageSet('test_key', 'hello')
    expect(storageGet('test_key')).toBe('hello')
  })

  it('returns null for missing key', () => {
    expect(storageGet('nonexistent')).toBeNull()
  })

  it('removes keys', () => {
    storageSet('to_remove', 'value')
    storageRemove('to_remove')
    expect(storageGet('to_remove')).toBeNull()
  })

  it('overwrites existing values', () => {
    storageSet('key', 'first')
    storageSet('key', 'second')
    expect(storageGet('key')).toBe('second')
  })
})
