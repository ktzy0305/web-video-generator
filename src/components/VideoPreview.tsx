import { useEffect, useState } from 'react'
import { Button } from '@radix-ui/themes'
import { AlertCircle, ArrowDownToLine, Check, ChevronLeft, ChevronRight, Clapperboard, Film, LoaderCircle, Maximize2, RefreshCw } from 'lucide-react'
import type { SavedJob } from '../lib/types'
import { apiPath } from '../lib/api'
import { terminal } from '../lib/types'
import { VideoPlayer } from './VideoPlayer'

export const statusLabels = {
  pending: 'Queued', in_progress: 'Creating', completed: 'Ready', failed: 'Failed', cancelled: 'Cancelled', expired: 'Expired',
}

export function VideoPreview({ selected, pollingError, onRetry }: {
  selected: SavedJob | null; pollingError: string | null; onRetry: () => void
}) {
  const [index, setIndex] = useState(0)
  const [mediaError, setMediaError] = useState<string | null>(null)
  const job = selected?.job
  useEffect(() => { setIndex(0); setMediaError(null) }, [job?.id])
  const outputs = job?.content_urls || []
  const source = outputs[index] ? apiPath(outputs[index]) : null
  const working = job && !terminal(job.status)
  const failed = job && terminal(job.status) && job.status !== 'completed'
  const progress = typeof job?.progress === 'number' ? Math.max(0, Math.min(100, job.progress)) : null
  return <section className="preview-panel" aria-labelledby="preview-title">
    <div className="preview-heading"><h2 id="preview-title">The viewing room</h2>
      {job ? <span className={`status-badge status-${job.status}`}><span />{statusLabels[job.status]}</span>
        : <span className="preview-label">Your scene, in motion</span>}
    </div>
    <div className={`viewing-canvas ${source ? 'has-video' : ''}`}>
      <div className="canvas-top"><span><Film size={14} /> Frame preview</span><Maximize2 size={15} /></div>
      {source && !mediaError ? <VideoPlayer key={source} source={source} onFailure={setMediaError} />
        : <div className="preview-empty">
          <div className={`film-symbol ${working ? 'is-working' : ''}`} aria-hidden="true"><div className="film-window">{working ? <LoaderCircle size={29} className="spinning" /> : failed || mediaError ? <AlertCircle size={29} /> : <Clapperboard size={32} strokeWidth={1.35} />}</div></div>
          <h3>{mediaError ? 'Preview unavailable' : working ? 'Your scene is taking shape' : failed ? `Generation ${job.status}` : job?.status === 'completed' ? 'Your video is ready' : 'An idea is all it takes.'}</h3>
          <p>{mediaError ? mediaError
            : working ? 'You can keep creating. We’ll check in on your video and bring it here when it’s ready.'
            : failed ? job.error || 'Try adjusting the prompt or checking your reference links before creating a new video.'
            : job?.status === 'completed' ? 'Check the result to load your video outputs.'
            : 'Describe a scene or bring a reference. Your finished video will play right here.'}</p>
          {working && <div className="progress-wrap"><div className="progress-track" role="progressbar" aria-label="Generation progress" aria-valuemin={0} aria-valuemax={100} {...(progress !== null ? { 'aria-valuenow': progress } : {})}><div style={{ width: progress !== null ? `${progress}%` : '35%' }} className={progress === null ? 'indeterminate' : ''} /></div><span>{progress !== null ? `${Math.round(progress)}% complete` : job.status_detail?.replaceAll('_', ' ') || 'Waiting for your scene'}</span></div>}
          {mediaError && <Button variant="outline" color="gray" onClick={() => setMediaError(null)}><RefreshCw size={14} />Reload video</Button>}
        </div>}
      <div className="canvas-bottom"><span className="canvas-dot" /><span>{job ? `Scene ${job.id.slice(-8)}` : 'Ready when you are'}</span></div>
    </div>
    {pollingError && <div className="polling-notice" role="alert"><AlertCircle size={18} /><div><p>{pollingError}</p><button type="button" className="text-button" onClick={onRetry}><RefreshCw size={13} />Resume status checks</button></div></div>}
    <div className="preview-toolbar">
      <span>{source ? <><Check size={15} /> Video ready</> : working ? <><LoaderCircle size={15} className="spinning" /> {statusLabels[job.status]}</> : <><Film size={15} /> {failed ? 'No output available' : 'Preview & download'}</>}</span>
      {source && <div className="output-actions">
        {outputs.length > 1 && <div className="output-pager"><button aria-label="Previous output" disabled={index === 0} onClick={() => { setIndex(index - 1); setMediaError(null) }}><ChevronLeft size={16} /></button><span>{index + 1} / {outputs.length}</span><button aria-label="Next output" disabled={index === outputs.length - 1} onClick={() => { setIndex(index + 1); setMediaError(null) }}><ChevronRight size={16} /></button></div>}
        <Button asChild size="2" variant="soft"><a href={source} download={`frame-${job!.id}-${index + 1}.mp4`}><ArrowDownToLine size={15} />Download</a></Button>
      </div>}
    </div>
    <div className="director-note"><div className="note-line" /><p><strong>Think like a director.</strong> Describe how the camera moves, where the light falls, and what changes in the frame.</p></div>
  </section>
}
