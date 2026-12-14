import type { GenerationRequest, VideoJob } from './types'

// The backend returns absolute local URLs. Keep traffic on our same-origin proxy,
// retaining regional origin and output-index parameters exactly as returned.
export function apiPath(value: string): string {
  const url = new URL(value, window.location.origin)
  if (!/^\/video-generation\/[A-Za-z0-9_-]+\/(status|result|content)$/.test(url.pathname)) {
    throw new Error('The server returned an unexpected job URL.')
  }
  return url.pathname + url.search
}

export class ApiError extends Error {
  constructor(message: string, public status: number, public retryAfter?: number) {
    super(message)
  }
}

function errorMessage(value: unknown): string {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.map((item) => errorMessage(item)).join('; ')
  if (value && typeof value === 'object') {
    const data = value as Record<string, unknown>
    for (const key of ['message', 'msg', 'error', 'detail']) {
      if (data[key]) return errorMessage(data[key])
    }
  }
  return 'The request could not be completed. Please try again.'
}

async function request(url: string, init: RequestInit = {}): Promise<VideoJob> {
  const timeout = AbortSignal.timeout(75_000)
  const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout
  let response: Response
  try {
    response = await fetch(url, { ...init, signal, cache: 'no-store' })
  } catch (error) {
    if (init.signal?.aborted) throw error
    throw new ApiError('Could not reach the server. Check that the backend is running.', 0)
  }
  const data: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const retry = response.headers.get('Retry-After')
    const seconds = retry ? Number(retry) || Math.max(0, (Date.parse(retry) - Date.now()) / 1000) : undefined
    throw new ApiError(errorMessage(data), response.status, seconds)
  }
  if (!data || typeof data !== 'object') {
    throw new ApiError('The server returned an unexpected response.', 502)
  }
  const job = data as VideoJob
  if (typeof job.id !== 'string' || !['pending', 'in_progress', 'completed', 'failed', 'cancelled', 'expired'].includes(job.status)
    || typeof job.polling_url !== 'string' || typeof job.result_url !== 'string'
    || !Array.isArray(job.content_urls) || !job.content_urls.every((url) => typeof url === 'string')) {
    throw new ApiError('The server returned an unexpected response.', 502)
  }
  apiPath(job.polling_url)
  apiPath(job.result_url)
  job.content_urls.forEach(apiPath)
  return job
}

export const createVideo = (body: GenerationRequest) => request('/video-generation/create', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
})
export const pollVideo = (job: VideoJob, signal: AbortSignal) => request(apiPath(job.polling_url), { signal })
export const getResult = (job: VideoJob, signal: AbortSignal) => request(apiPath(job.result_url), { signal })
