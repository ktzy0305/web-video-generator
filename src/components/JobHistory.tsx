import { Clock3, Film, Play } from 'lucide-react'
import { modeLabels } from '../lib/types'
import type { SavedJob } from '../lib/types'
import { statusLabels } from './VideoPreview'

export function JobHistory({ jobs, selectedId, onSelect }: { jobs: SavedJob[]; selectedId?: string; onSelect: (id: string) => void }) {
  return <section className="history" id="recent-scenes" aria-labelledby="history-title">
    <div className="history-heading"><div><h2 id="history-title">Recent scenes <span>{jobs.length}</span></h2><p>Saved in this browser so you can pick up where you left off.</p></div><Clock3 size={20} /></div>
    {!jobs.length ? <div className="history-empty"><Film size={23} strokeWidth={1.5} /><div><strong>A fresh reel.</strong><p>Your generated scenes will appear here.</p></div></div>
      : <ul className="history-list">{jobs.map((saved) => <li key={saved.job.id}>
        <button className={`history-item ${saved.job.id === selectedId ? 'is-selected' : ''}`} onClick={() => onSelect(saved.job.id)} aria-pressed={saved.job.id === selectedId}>
          <span className="history-thumbnail"><Play size={18} /></span>
          <span className="history-description"><strong>{saved.prompt}</strong><span>{modeLabels[saved.mode]}<span className="history-time">{new Date(saved.createdAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span></span></span>
          <span className={`status-badge status-${saved.job.status}`}><span />{statusLabels[saved.job.status]}</span>
        </button>
      </li>)}</ul>}
  </section>
}
