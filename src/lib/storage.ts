import type { SavedJob } from './types'
import { apiPath } from './api'

const key = 'frame.jobs.v1'
export function loadJobs(): SavedJob[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) || '[]')
    if (!Array.isArray(parsed)) return []
    return parsed.filter((value): value is SavedJob => {
      if (!value?.job?.id || !Array.isArray(value.job.content_urls) || typeof value.prompt !== 'string' || typeof value.createdAt !== 'number') return false
      if (!['prompt', 'image', 'audio', 'image-audio', 'video'].includes(value.mode)) return false
      if (!['pending', 'in_progress', 'completed', 'failed', 'cancelled', 'expired'].includes(value.job.status)) return false
      try { apiPath(value.job.polling_url); apiPath(value.job.result_url); value.job.content_urls.forEach(apiPath); return true } catch { return false }
    }).slice(0, 20)
  } catch { return [] }
}
export function saveJobs(jobs: SavedJob[]) {
  try { localStorage.setItem(key, JSON.stringify(jobs.slice(0, 20))) } catch { /* Private/full storage must not interrupt a job. */ }
}
