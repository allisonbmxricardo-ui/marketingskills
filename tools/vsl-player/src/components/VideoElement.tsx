import { forwardRef } from 'react'

interface VideoElementProps {
  src: string
  poster?: string
  muted?: boolean
  autoPlay?: boolean
  playsInline?: boolean
  className?: string
}

const VideoElement = forwardRef<HTMLVideoElement, VideoElementProps>(
  ({ src, poster, muted = false, autoPlay = false, playsInline = true, className }, ref) => {
    return (
      <video
        ref={ref}
        src={src}
        poster={poster}
        muted={muted}
        autoPlay={autoPlay}
        playsInline={playsInline}
        preload="metadata"
        className={className}
        style={{ width: '100%', height: '100%', display: 'block', objectFit: 'cover' }}
      />
    )
  }
)

VideoElement.displayName = 'VideoElement'

export default VideoElement
