import type { PlayerContext } from './types'
import type { VSLConfig, PauseMessage, VSLStage } from '../config/schema'
import { findIntervalMessage, findStage } from '../utils/time'

export function selectActivePauseMessage(
  context: PlayerContext,
  config: VSLConfig,
): PauseMessage | null {
  return findIntervalMessage(context.currentTime, config.pauseMessages)
}

export function selectActiveStage(
  context: PlayerContext,
  config: VSLConfig,
): VSLStage | null {
  return findStage(context.currentTime, config.stages)
}

export function selectShowCheckoutOption(context: PlayerContext): boolean {
  return context.session?.hasReachedCheckout ?? false
}

export function selectCanSeek(
  targetTime: number,
  context: PlayerContext,
  checkoutTriggerSeconds: number,
): boolean {
  const hwm = context.session?.highWaterMarkSeconds ?? 0
  const blocked =
    targetTime > hwm &&
    targetTime >= checkoutTriggerSeconds &&
    !context.session?.hasReachedCheckout
  return !blocked
}
