import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiPath, createVideo } from './api'

vi.stubGlobal('window', { location: { origin: 'http://localhost:5173' } })
afterEach(() => { vi.restoreAllMocks() })

describe('backend URLs', () => {
  it('keeps regional and output parameters while using the frontend origin', () => {
    expect(apiPath('http://127.0.0.1:8000/video-generation/job-123/content?origin=https%3A%2F%2Feu.openrouter.ai&index=1'))
      .toBe('/video-generation/job-123/content?origin=https%3A%2F%2Feu.openrouter.ai&index=1')
  })
  it('rejects unexpected endpoints', () => {
    expect(() => apiPath('https://example.com/api/keys')).toThrow('unexpected job URL')
  })
})

describe('API failures', () => {
  const body = { prompt: 'Test', duration: 5, aspect_ratio: '9:16', resolution: '720p', generate_audio: true }
  it('extracts FastAPI validation messages', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ detail: [{ msg: 'Invalid media URL' }] }), { status: 422 }))
    await expect(createVideo(body)).rejects.toThrow('Invalid media URL')
  })
  it('does not retry a failed paid submission', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network error'))
    await expect(createVideo(body)).rejects.toThrow('Could not reach')
    expect(fetch).toHaveBeenCalledTimes(1)
  })
  it('rejects incomplete successful responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ id: 'job-123', status: 'pending' })))
    await expect(createVideo(body)).rejects.toThrow('unexpected response')
  })
})
