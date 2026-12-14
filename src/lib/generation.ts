import type { FormValues, GenerationRequest, Reference } from './types'

export function isHttpsUrl(value: string): boolean {
  try { return new URL(value).protocol === 'https:' } catch { return false }
}

export function buildRequest(form: FormValues): GenerationRequest {
  if (!form.prompt.trim()) throw new Error('Describe the video you want to create.')
  const required: [boolean, string, string][] = [
    [form.mode === 'image' || form.mode === 'image-audio', form.imageUrl, 'image'],
    [form.mode === 'audio' || form.mode === 'image-audio', form.audioUrl, 'audio'],
    [form.mode === 'video', form.videoUrl, 'video'],
  ]
  for (const [needed, value, label] of required) {
    if (needed && !isHttpsUrl(value.trim())) throw new Error(`Enter a public HTTPS ${label} URL.`)
  }
  const body: GenerationRequest = {
    prompt: form.prompt.trim(), duration: Number(form.duration),
    aspect_ratio: form.aspectRatio, resolution: form.resolution,
    generate_audio: form.generateAudio,
  }
  const references: Reference[] = []
  if (form.mode === 'image') {
    body.frame_images = [{ type: 'image_url', image_url: { url: form.imageUrl.trim() }, frame_type: 'first_frame' }]
  }
  if (form.mode === 'image-audio') references.push({ type: 'image_url', image_url: { url: form.imageUrl.trim() } })
  if (form.mode === 'audio' || form.mode === 'image-audio') references.push({ type: 'audio_url', audio_url: { url: form.audioUrl.trim() } })
  if (form.mode === 'video') references.push({ type: 'video_url', video_url: { url: form.videoUrl.trim() } })
  if (references.length) body.input_references = references
  return body
}
