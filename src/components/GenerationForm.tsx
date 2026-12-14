import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button, Select, Switch, Tabs, TextArea, TextField } from '@radix-ui/themes'
import { AudioLines, Film, Image, Layers, Link, LoaderCircle, Sparkles, Type, WandSparkles } from 'lucide-react'
import { isHttpsUrl } from '../lib/generation'
import { modeLabels } from '../lib/types'
import type { FormValues, Mode } from '../lib/types'

const modes: { value: Mode; label: string; icon: typeof Type }[] = [
  { value: 'prompt', label: 'Prompt', icon: Type },
  { value: 'image', label: 'Image', icon: Image },
  { value: 'audio', label: 'Audio', icon: AudioLines },
  { value: 'image-audio', label: 'Image + audio', icon: Layers },
  { value: 'video', label: 'Video', icon: Film },
]
const ideas = [
  { label: 'Coastal escape', prompt: 'A cinematic aerial shot glides over a rugged coastline at sunrise. Soft waves curl around the cliffs, morning mist catches the light, and the camera slowly moves toward the horizon.' },
  { label: 'City after hours', prompt: 'A slow tracking shot through a rain-soaked Tokyo street at night. Neon signs reflect in puddles, a cyclist passes through the frame, and steam rises from a small noodle shop.' },
  { label: 'Product close-up', prompt: 'A minimal studio shot of a glass perfume bottle on a pale stone pedestal. The camera slowly orbits as sunlight moves across the glass, revealing delicate reflections and soft shadows.' },
]

function MediaInput({ kind, value, onChange }: { kind: 'image' | 'audio' | 'video'; value: string; onChange: (value: string) => void }) {
  const [preview, setPreview] = useState(false)
  const [failed, setFailed] = useState(false)
  const id = `${kind}-url`
  return <div className="media-input">
    <label htmlFor={id}>{kind === 'image' ? 'Image URL' : kind === 'audio' ? 'Audio URL' : 'Video URL'}</label>
    <TextField.Root id={id} type="url" size="3" value={value} required pattern="https://.*"
      placeholder={`https://example.com/${kind === 'image' ? 'photo.png' : kind === 'audio' ? 'voiceover.mp3' : 'clip.mp4'}`}
      onChange={(event) => { onChange(event.target.value); setPreview(false); setFailed(false) }}>
      <TextField.Slot><Link size={16} /></TextField.Slot>
    </TextField.Root>
    <div className="media-help"><span>Use a public HTTPS link to your {kind}.</span>
      {isHttpsUrl(value) && <button className="text-button" type="button" onClick={() => { setPreview(!preview); setFailed(false) }}>{preview ? 'Hide preview' : 'Preview'}</button>}
    </div>
    {preview && <div className="input-preview">
      {failed ? <p>Preview unavailable. Check that the link opens the media directly without signing in.</p>
        : kind === 'image' ? <img src={value} alt="Reference image" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
        : kind === 'audio' ? <audio src={value} controls preload="metadata" onError={() => setFailed(true)} />
        : <video src={value} controls preload="metadata" playsInline onError={() => setFailed(true)} />}
    </div>}
  </div>
}

function Setting({ id, label, value, onChange, options }: {
  id: string; label: string; value: string; onChange: (value: string) => void; options: [string, string][]
}) {
  return <div className="setting"><label htmlFor={id}>{label}</label>
    <Select.Root value={value} onValueChange={onChange}>
      <Select.Trigger id={id} aria-label={label} variant="surface" radius="medium" />
      <Select.Content position="popper">{options.map(([value, name]) => <Select.Item key={value} value={value}>{name}</Select.Item>)}</Select.Content>
    </Select.Root>
  </div>
}

export function GenerationForm({ submitting, onSubmit, error, dismissError }: {
  submitting: boolean; onSubmit: (form: FormValues) => Promise<void>; error: string | null; dismissError: () => void
}) {
  const [form, setForm] = useState<FormValues>({
    mode: 'prompt', prompt: '', imageUrl: '', audioUrl: '', videoUrl: '',
    duration: '5', aspectRatio: '9:16', resolution: '720p', generateAudio: true,
  })
  function set<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setForm((previous) => ({ ...previous, [key]: value }))
    dismissError()
  }
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); void onSubmit(form) }
  return <section className="composer" aria-labelledby="composer-title">
    <div className="panel-heading"><div className="heading-icon"><WandSparkles size={19} /></div>
      <div><h2 id="composer-title">Create a scene</h2><p>Choose your starting point. Make it yours.</p></div>
    </div>
    <form onSubmit={submit}>
      <fieldset disabled={submitting}>
        <legend className="sr-only">Video generation settings</legend>
        <Tabs.Root value={form.mode} onValueChange={(value) => set('mode', value as Mode)}>
          <Tabs.List className="mode-tabs" aria-label="Generation mode" wrap="wrap">
            {modes.map(({ value, label, icon: Icon }) => <Tabs.Trigger key={value} value={value}><Icon size={16} /><span>{label}</span></Tabs.Trigger>)}
          </Tabs.List>
          {modes.map(({ value }) => <Tabs.Content key={value} value={value} className="mode-content">
            <h3 className="sr-only">{modeLabels[value]}</h3>
            {(value === 'image' || value === 'image-audio') && <MediaInput kind="image" value={form.imageUrl} onChange={(value) => set('imageUrl', value)} />}
            {(value === 'audio' || value === 'image-audio') && <MediaInput kind="audio" value={form.audioUrl} onChange={(value) => set('audioUrl', value)} />}
            {value === 'video' && <MediaInput kind="video" value={form.videoUrl} onChange={(value) => set('videoUrl', value)} />}
          </Tabs.Content>)}
        </Tabs.Root>
        <div className="prompt-field">
          <div className="label-row"><label htmlFor="prompt">Describe your video</label><span>{form.prompt.length.toLocaleString()} / 5,000</span></div>
          <TextArea id="prompt" className="prompt-area" size="3" required maxLength={5000} value={form.prompt}
            onChange={(event) => set('prompt', event.target.value)}
            placeholder={form.mode === 'prompt' ? 'A quiet coastline at sunrise. The camera drifts over the water as the first light reaches the cliffs…' : 'Describe the scene, movement, and mood. Tell us how to use your reference…'} />
          <p className="field-hint">A clear subject, a little movement, and a mood go a long way.</p>
        </div>
        <div className="ideas"><span><Sparkles size={13} /> Try an idea</span>
          {ideas.map((idea) => <button type="button" key={idea.label} onClick={() => set('prompt', idea.prompt)}>{idea.label}</button>)}
        </div>
        <div className="settings-divider"><span>Make it fit</span></div>
        <div className="settings-grid">
          <Setting id="aspect-ratio" label="Aspect ratio" value={form.aspectRatio} onChange={(value) => set('aspectRatio', value)} options={[
            ['9:16', '9:16 Portrait'], ['16:9', '16:9 Landscape'], ['1:1', '1:1 Square'], ['4:3', '4:3 Classic'], ['3:4', '3:4 Portrait'], ['21:9', '21:9 Cinema'],
          ]} />
          <Setting id="duration" label="Duration" value={form.duration} onChange={(value) => set('duration', value)} options={[
            ['4', '4 seconds'], ['5', '5 seconds'], ['8', '8 seconds'], ['10', '10 seconds'], ['15', '15 seconds'], ['20', '20 seconds'], ['30', '30 seconds'],
          ]} />
          <Setting id="resolution" label="Resolution" value={form.resolution} onChange={(value) => set('resolution', value)} options={[
            ['480p', '480p'], ['720p', '720p HD'], ['1080p', '1080p Full HD'],
          ]} />
        </div>
        <div className="audio-setting"><div className="audio-label"><AudioLines size={19} /><div><label htmlFor="generate-audio">Generate sound</label><p>Add an audio track to your video.</p></div></div>
          <Switch id="generate-audio" checked={form.generateAudio} onCheckedChange={(checked) => set('generateAudio', checked)} />
        </div>
      </fieldset>
      {error && <div className="error-notice" role="alert"><strong>Couldn’t submit your video</strong><p>{error}</p></div>}
      <Button className="generate-button" size="4" type="submit" disabled={submitting}>
        {submitting ? <LoaderCircle className="spinning" size={19} /> : <WandSparkles size={19} />}
        {submitting ? 'Submitting your video…' : 'Generate video'}
      </Button>
      <p className="credit-note">Generation uses your OpenRouter credits. Settings affect cost.</p>
    </form>
  </section>
}
