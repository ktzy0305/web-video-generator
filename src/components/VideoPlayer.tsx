import { useEffect, useState } from 'react'
import type { SyntheticEvent } from 'react'
import { LoaderCircle } from 'lucide-react'

// Some provider MP4s keep their moov atom at the end, while the content API
// ignores Range and omits Content-Length. If streaming fails, buffer the file
// once and use a browser-local URL, which provides a seekable complete source.
export function VideoPlayer({ source, onFailure }: { source: string; onFailure: (message: string) => void }) {
  const [buffered, setBuffered] = useState(false)
  const [blobUrl, setBlobUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!buffered) return
    const controller = new AbortController()
    let objectUrl: string | undefined
    async function loadFile() {
      try {
        const response = await fetch(source, {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(120_000)]),
          cache: 'no-store',
        })
        if (!response.ok) {
          throw new Error(response.status === 404 || response.status === 410
            ? 'This video is no longer available from the provider.'
            : 'The video could not be loaded. Check the server connection and try again.')
        }
        const blob = await response.blob()
        if (blob.size === 0 || blob.type.includes('json') || blob.type.includes('text/')) {
          throw new Error('The server did not return a video file. Try loading the video again.')
        }
        if (controller.signal.aborted) return
        objectUrl = URL.createObjectURL(blob.type.startsWith('video/') ? blob : new Blob([blob], { type: 'video/mp4' }))
        setBlobUrl(objectUrl)
      } catch (cause) {
        if (!controller.signal.aborted) {
          onFailure(cause instanceof Error ? cause.message : 'Could not load the video for playback.')
        }
      }
    }
    void loadFile()
    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [buffered, source, onFailure])

  function handleError(event: SyntheticEvent<HTMLVideoElement>) {
    if (!buffered) {
      setBuffered(true)
      return
    }
    const code = event.currentTarget.error?.code
    onFailure(code === 3 || code === 4
      ? 'This browser could not decode the video. You can still download the original file and open it in a video player.'
      : 'Playback was interrupted. Try loading the video again, or download the original file.')
  }

  if (buffered && !blobUrl) {
    return <div className="playback-loading" role="status"><LoaderCircle className="spinning" size={25} /><strong>Loading video for playback…</strong><p>Preparing the complete file so your browser can play and seek it.</p></div>
  }
  return <video key={blobUrl || source} className="result-video" controls playsInline preload="metadata"
    src={blobUrl || source} aria-label="Generated video" onError={handleError} />
}
