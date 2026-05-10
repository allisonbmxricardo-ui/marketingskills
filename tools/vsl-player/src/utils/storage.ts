type StorageBackend = 'localStorage' | 'sessionStorage' | 'memory'

const memoryStore: Record<string, string> = {}

function getBackend(): StorageBackend {
  try {
    const k = '__vsl_test__'
    localStorage.setItem(k, '1')
    localStorage.removeItem(k)
    return 'localStorage'
  } catch {
    try {
      const k = '__vsl_test__'
      sessionStorage.setItem(k, '1')
      sessionStorage.removeItem(k)
      return 'sessionStorage'
    } catch {
      return 'memory'
    }
  }
}

let resolvedBackend: StorageBackend | null = null

function getStorage(): Storage | null {
  if (!resolvedBackend) resolvedBackend = getBackend()
  if (resolvedBackend === 'localStorage') return localStorage
  if (resolvedBackend === 'sessionStorage') return sessionStorage
  return null
}

export function storageGet(key: string): string | null {
  const s = getStorage()
  if (s) {
    try { return s.getItem(key) } catch { /* fall through */ }
  }
  return memoryStore[key] ?? null
}

export function storageSet(key: string, value: string): void {
  const s = getStorage()
  if (s) {
    try { s.setItem(key, value); return } catch { /* fall through */ }
  }
  memoryStore[key] = value
}

export function storageRemove(key: string): void {
  const s = getStorage()
  if (s) {
    try { s.removeItem(key); return } catch { /* fall through */ }
  }
  delete memoryStore[key]
}

export function getStorageBackend(): StorageBackend {
  if (!resolvedBackend) resolvedBackend = getBackend()
  return resolvedBackend
}
