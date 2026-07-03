import { useRef, useCallback, useEffect } from 'react'
import { detectAutoplayCapability } from '../utils/browser'
import type { PlayerEvent } from '../state/types'

type Dispatch = (event: PlayerEvent) => void

export interface VideoPlayerControls {
  play: () => Promise<void>
  pause: () => void
  seek: (seconds: number) => void
  mute: () => void
  unmute: () => void
  setVolume: (v: number) => void
  retry: () => void
}

export function useVideoPlayer(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  dispatch: Dispatch,
  isMuted: boolean,
) {
  const checkoutAutoplayProbed = useRef(false)

  // Probe autoplay capability on mount
  useEffect(() => {
    if (checkoutAutoplayProbed.current) return
    checkoutAutoplayProbed.current = true

    detectAutoplayCapability().then(({ allowed, requiresMuted }) => {
      if (!allowed) {
        dispatch({ type: 'AUTOPLAY_BLOCKED' })
      } else if (requiresMuted) {
        // Will start muted — browser allowed muted autoplay
        dispatch({ type: 'AUTOPLAY_BLOCKED' })
      } else {
        dispatch({ type: 'AUTOPLAY_ALLOWED' })
      }
    })
  }, [dispatch])

  // Attach native video event listeners
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const onLoadedMetadata = () => dispatch({ type: 'VIDEO_LOADED', duration: video.duration })
    const onTimeUpdate = () => dispatch({ type: 'TICK', currentTime: video.currentTime, duration: video.duration })
    const onPlay = () => dispatch({ type: 'PLAY' })
    const onPause = () => dispatch({ type: 'PAUSE' })
    const onWaiting = () => dispatch({ type: 'VIDEO_STALLED' })
    const onPlaying = () => dispatch({ type: 'VIDEO_RESUMED' })
    const onEnded = () => dispatch({ type: 'VIDEO_ENDED' })
    const onError = () => {
      const err = video.error
      dispatch({ type: 'VIDEO_ERROR', message: err?.message ?? 'Video load error' })
    }

    video.addEventListener('loadedmetadata', onLoadedMetadata)
    video.addEventListener('timeupdate', onTimeUpdate)
    video.addEventListener('play', onPlay)
    video.addEventListener('pause', onPause)
    video.addEventListener('waiting', onWaiting)
    video.addEventListener('playing', onPlaying)
    video.addEventListener('ended', onEnded)
    video.addEventListener('error', onError)

    return () => {
      video.removeEventListener('loadedmetadata', onLoadedMetadata)
      video.removeEventListener('timeupdate', onTimeUpdate)
      video.removeEventListener('play', onPlay)
      video.removeEventListener('pause', onPause)
      video.removeEventListener('waiting', onWaiting)
      video.removeEventListener('playing', onPlaying)
      video.removeEventListener('ended', onEnded)
      video.removeEventListener('error', onError)
    }
  }, [videoRef, dispatch])

  const play = useCallback(async () => {
    const video = videoRef.current
    if (!video) return
    try {
      await video.play()
    } catch {
      dispatch({ type: 'AUTOPLAY_BLOCKED' })
    }
  }, [videoRef, dispatch])

  const pause = useCallback(() => {
    videoRef.current?.pause()
  }, [videoRef])

  const seek = useCallback((seconds: number) => {
    const video = videoRef.current
    if (!video) return
    video.currentTime = Math.max(0, Math.min(seconds, video.duration || 0))
  }, [videoRef])

  const mute = useCallback(() => {
    if (videoRef.current) videoRef.current.muted = true
  }, [videoRef])

  const unmute = useCallback(() => {
    if (videoRef.current) videoRef.current.muted = false
  }, [videoRef])

  const setVolume = useCallback((v: number) => {
    if (videoRef.current) videoRef.current.volume = Math.max(0, Math.min(1, v))
  }, [videoRef])

  const retry = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    video.load()
    dispatch({ type: 'VIDEO_RETRY' })
  }, [videoRef, dispatch])

  // Sync muted state
  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = isMuted
  }, [videoRef, isMuted])

  return { play, pause, seek, mute, unmute, setVolume, retry }
}
