import type { PauseMessage, VSLStage } from '../config/schema'

export function formatTime(seconds: number): string {
  const s = Math.floor(seconds)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  }
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

export function findIntervalMessage(
  currentTime: number,
  messages: PauseMessage[],
): PauseMessage | null {
  for (const msg of messages) {
    if (currentTime >= msg.fromSeconds && currentTime < msg.toSeconds) {
      return msg
    }
  }
  // fallback: last message
  return messages.length > 0 ? messages[messages.length - 1]! : null
}

export function findStage(
  currentTime: number,
  stages: VSLStage[],
): VSLStage | null {
  for (const stage of stages) {
    if (currentTime >= stage.fromSeconds && currentTime < stage.toSeconds) {
      return stage
    }
  }
  return null
}

export function calcPercentage(currentTime: number, duration: number): number {
  if (duration <= 0) return 0
  return Math.min(100, Math.round((currentTime / duration) * 100))
}
