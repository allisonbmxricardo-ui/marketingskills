export function isMobile(): boolean {
  if (typeof window === 'undefined') return false
  return (
    window.innerWidth < 768 ||
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
  )
}

export async function detectAutoplayCapability(): Promise<{ allowed: boolean; requiresMuted: boolean }> {
  try {
    const video = document.createElement('video')
    video.muted = false
    video.src = 'data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAAIZnJlZQAAAr1tZGF0'
    await video.play()
    video.pause()
    return { allowed: true, requiresMuted: false }
  } catch {
    // try muted
    try {
      const video = document.createElement('video')
      video.muted = true
      video.src = 'data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAAIZnJlZQAAAr1tZGF0'
      await video.play()
      video.pause()
      return { allowed: true, requiresMuted: true }
    } catch {
      return { allowed: false, requiresMuted: true }
    }
  }
}

export function generateSessionId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}
