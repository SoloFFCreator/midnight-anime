import { useEffect, useMemo, useRef, useState } from 'react'
import { HlsJsVideo } from '@videojs/react/media/hlsjs-video'
import { VideoPlayer, VideoSkin } from '@videojs/react/video'
import '@material/web/select/outlined-select.js'
import '@material/web/select/select-option.js'
import '@material/web/button/filled-button.js'

function Icon({ name, className = 'h-5 w-5' }) {
  const paths = {
    retry: <path d="M20 11a8 8 0 1 0 2 5.3M20 4v7h-7" />,
    captions: <><path d="M4 5h16v14H4z" /><path d="M8 10h3M13 10h3M8 14h2M12 14h4" /></>,
  }
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

function setTrackMode(video, selectedId) {
  const textTracks = video?.textTracks
  if (!textTracks) return
  for (let index = 0; index < textTracks.length; index += 1) {
    const track = textTracks[index]
    track.mode = selectedId !== 'off' && track.id === selectedId ? 'showing' : 'disabled'
  }
}

export default function DirectMediaPlayer({ source, subtitleTracks = [], onRetry, onEnded }) {
  const videoRef = useRef(null)
  const [error, setError] = useState('')
  const [buffering, setBuffering] = useState(true)
  const [subtitleTrack, setSubtitleTrack] = useState('off')
  const [playbackRate, setPlaybackRate] = useState(1)

  const hlsSource = useMemo(() => {
    if (!source?.url) return null
    const safeHeaders = Object.fromEntries(
      Object.entries(source.headers || {}).filter(([key]) => !/^(user-agent|host|origin|referer|content-length|connection)$/i.test(key)),
    )
    return {
      src: source.url,
      type: 'application/x-mpegURL',
      preferPlayback: 'mse',
      engine: {
        hlsJs: {
          enableWorker: true,
          lowLatencyMode: false,
          xhrSetup: (xhr) => {
            Object.entries(safeHeaders).forEach(([key, value]) => xhr.setRequestHeader(key, value))
          },
        },
      },
    }
  }, [source])

  useEffect(() => {
    const video = videoRef.current
    if (!video || !hlsSource) return undefined
    setError('')
    setBuffering(true)
    setSubtitleTrack('off')
    video.playbackRate = playbackRate
    const onLoadedMetadata = () => setBuffering(false)
    const onPlaying = () => setBuffering(false)
    const onWaiting = () => setBuffering(true)
    const onEndedInternal = () => onEnded?.()
    const onVideoError = () => setError('This stream could not be played. Please retry.')
    video.addEventListener('loadedmetadata', onLoadedMetadata)
    video.addEventListener('playing', onPlaying)
    video.addEventListener('waiting', onWaiting)
    video.addEventListener('ended', onEndedInternal)
    video.addEventListener('error', onVideoError)
    return () => {
      video.removeEventListener('loadedmetadata', onLoadedMetadata)
      video.removeEventListener('playing', onPlaying)
      video.removeEventListener('waiting', onWaiting)
      video.removeEventListener('ended', onEndedInternal)
      video.removeEventListener('error', onVideoError)
    }
  }, [hlsSource, onEnded, playbackRate])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return undefined
    const onKeyDown = (event) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement || event.target instanceof HTMLElement && event.target.tagName.startsWith('MD-')) return
      if (event.code === 'Space') { event.preventDefault(); video.paused ? video.play().catch(() => setError('Playback was blocked. Press play again.')) : video.pause() }
      if (event.key.toLowerCase() === 'm') video.muted = !video.muted
      if (event.key === 'ArrowLeft') video.currentTime = Math.max(0, video.currentTime - 10)
      if (event.key === 'ArrowRight') video.currentTime = Math.min(video.duration || Infinity, video.currentTime + 10)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [hlsSource])

  useEffect(() => {
    setTrackMode(videoRef.current, subtitleTrack)
  }, [subtitleTrack, subtitleTracks])

  function changeSubtitle(event) {
    const value = event.target.value || 'off'
    setSubtitleTrack(value)
    setTrackMode(videoRef.current, value)
  }

  function changeSpeed(event) {
    const value = Number(event.target.value || 1)
    setPlaybackRate(value)
    if (videoRef.current) videoRef.current.playbackRate = value
  }

  if (!hlsSource) return null

  return (
    <div className="relative h-full w-full overflow-hidden bg-black text-white">
      <VideoPlayer className="midnight-video-player h-full w-full" controls>
        <VideoSkin>
          <HlsJsVideo ref={videoRef} source={hlsSource} playsInline preload="metadata">
            {subtitleTracks.map((track) => (
              <track key={track.id} id={track.id} kind={track.kind || 'subtitles'} label={track.label} srcLang={track.language || 'en'} src={track.src} default={Boolean(track.default)} />
            ))}
          </HlsJsVideo>
        </VideoSkin>
      </VideoPlayer>

      {buffering && !error && <div className="pointer-events-none absolute inset-0 flex items-center justify-center"><div className="h-10 w-10 animate-spin rounded-full border-2 border-white/25 border-t-or" /></div>}

      {error && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/75 px-6 text-center">
          <p className="text-sm font-bold text-white">Playback unavailable</p>
          <p className="max-w-sm text-xs leading-relaxed text-white/60">{error}</p>
          <md-filled-button onClick={onRetry}><Icon name="retry" className="mr-1 h-4 w-4" />Retry</md-filled-button>
        </div>
      )}

      <div className="absolute bottom-14 right-3 z-10 flex max-w-[calc(100%-1.5rem)] items-center gap-2 rounded-xl bg-black/70 p-2 backdrop-blur-md sm:right-5">
        {subtitleTracks.length > 0 && <md-outlined-select label="Subtitles" value={subtitleTrack} onChange={changeSubtitle} class="player-material-select">
          <md-select-option value="off">Off</md-select-option>
          {subtitleTracks.map((track) => <md-select-option key={track.id} value={track.id}>{track.label}</md-select-option>)}
        </md-outlined-select>}
        <md-outlined-select label="Speed" value={String(playbackRate)} onChange={changeSpeed} class="player-material-select player-speed-select">
          {[0.75, 1, 1.25, 1.5, 2].map((rate) => <md-select-option key={rate} value={String(rate)}>{rate}x</md-select-option>)}
        </md-outlined-select>
      </div>
    </div>
  )
}
