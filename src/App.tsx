import { ArrowUpRight, Aperture, CircleHelp, Clapperboard } from 'lucide-react'
import { GenerationForm } from './components/GenerationForm'
import { VideoPreview } from './components/VideoPreview'
import { JobHistory } from './components/JobHistory'
import { useVideoJobs } from './hooks/useVideoJobs'

export default function App() {
  const studio = useVideoJobs()
  return <>
    <a className="skip-link" href="#create">Skip to video creator</a>
    <header className="site-header"><div className="header-inner">
      <a className="brand" href="#" aria-label="Frame home"><span className="brand-mark"><Aperture size={24} strokeWidth={1.7} /></span>frame<span className="brand-subtitle">Video studio</span></a>
      <nav aria-label="Main navigation"><a href="#create" className="nav-active">Studio</a><a href="#recent-scenes">Recent scenes</a></nav>
      <a className="help-link" href="https://openrouter.ai/bytedance/seedance-2.5" target="_blank" rel="noreferrer"><CircleHelp size={17} /><span>Model guide</span><ArrowUpRight size={14} /></a>
    </div></header>
    <main className="main-shell" id="create">
      <div className="intro"><div><h1>Your next video starts here.</h1><p>A prompt, a reference, a little imagination. Let’s make a scene.</p></div>
        <div className="model-pill"><span className="model-symbol"><Clapperboard size={18} /></span><div><strong>Seedance 2.5</strong><span>By ByteDance</span></div></div>
      </div>
      <div className="workspace">
        <GenerationForm submitting={studio.submitting} onSubmit={studio.submit} error={studio.error} dismissError={studio.dismissError} />
        <VideoPreview selected={studio.selected} pollingError={studio.pollingError} onRetry={studio.retry} />
      </div>
      <JobHistory jobs={studio.jobs} selectedId={studio.selected?.job.id} onSelect={studio.select} />
    </main>
    <footer className="site-footer"><span><Aperture size={15} /> A space for moving ideas.</span><span>Made with OpenRouter <ArrowUpRight size={12} /></span></footer>
    <div className="sr-only" role="status" aria-live="polite">{studio.submitting ? 'Submitting video.' : studio.selected ? `Selected video status: ${studio.selected.job.status}.` : 'Ready to create a video.'}</div>
  </>
}
