import { describe, expect, it } from 'vitest'
import { buildRequest } from './generation'
import type { FormValues, Mode } from './types'

const base: FormValues = { mode: 'prompt', prompt: '  A coastline at dawn  ', imageUrl: 'https://example.com/photo.png', audioUrl: 'https://example.com/audio.mp3', videoUrl: 'https://example.com/video.mp4', duration: '5', aspectRatio: '9:16', resolution: '720p', generateAudio: true }

describe('OpenRouter request mapping', () => {
  it('maps prompt-only generation without references', () => {
    expect(buildRequest(base)).toEqual({ prompt: 'A coastline at dawn', duration: 5, aspect_ratio: '9:16', resolution: '720p', generate_audio: true })
  })
  it('maps an image to a first-frame anchor', () => {
    expect(buildRequest({ ...base, mode: 'image' }).frame_images).toEqual([{ type: 'image_url', image_url: { url: base.imageUrl }, frame_type: 'first_frame' }])
  })
  it.each<[Mode, string[]]>([['audio', ['audio_url']], ['image-audio', ['image_url', 'audio_url']], ['video', ['video_url']]])('maps %s to input references', (mode, types) => {
    const request = buildRequest({ ...base, mode })
    expect(request.input_references?.map((reference) => reference.type)).toEqual(types)
    expect(request.frame_images).toBeUndefined()
  })
  it('rejects blank prompts and non-HTTPS references', () => {
    expect(() => buildRequest({ ...base, prompt: ' ' })).toThrow('Describe')
    expect(() => buildRequest({ ...base, mode: 'image', imageUrl: 'http://example.com/image.png' })).toThrow('HTTPS image')
    expect(() => buildRequest({ ...base, mode: 'image-audio', audioUrl: '' })).toThrow('HTTPS audio')
  })
})
