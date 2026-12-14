import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, createVideo, getResult, pollVideo } from '../lib/api'
import { buildRequest } from '../lib/generation'
import { loadJobs, saveJobs } from '../lib/storage'
import { terminal } from '../lib/types'
import type { FormValues, SavedJob, VideoJob } from '../lib/types'

const needsPolling = ({ job }: SavedJob) => !terminal(job.status) || (job.status === 'completed' && job.content_urls.length === 0)

export function useVideoJobs() {
  const [jobs, setJobs] = useState<SavedJob[]>(loadJobs)
  const [selectedId, setSelectedId] = useState<string | null>(() => jobs[0]?.job.id ?? null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pollingError, setPollingError] = useState<string | null>(null)
  const [retryVersion, setRetryVersion] = useState(0)
  const submittingRef = useRef(false)
  const selected = jobs.find(({ job }) => job.id === selectedId) ?? null

  useEffect(() => { saveJobs(jobs) }, [jobs])

  const updateJob = useCallback((next: VideoJob) => {
    setJobs((current) => current.map((saved) => saved.job.id === next.id ? { ...saved, job: next } : saved))
  }, [])

  // Poll every active job, even when another job is selected. One request at a
  // time per job; teardown aborts in-flight work on unmount or job-set changes.
  const activeIds = jobs.filter(needsPolling).map(({ job }) => job.id).join(',')
  useEffect(() => {
    const controller = new AbortController()
    const timers = new Set<ReturnType<typeof setTimeout>>()
    setPollingError(null)
    const schedule = (run: () => void, delay: number) => {
      const timer = setTimeout(() => { timers.delete(timer); run() }, delay)
      timers.add(timer)
    }
    const poll = async (saved: SavedJob, attempts = 0) => {
      try {
        let next = await pollVideo(saved.job, controller.signal)
        if (next.status === 'completed') next = await getResult(next, controller.signal)
        if (controller.signal.aborted) return
        updateJob(next)
        setPollingError(null)
        if (!terminal(next.status)) schedule(() => { void poll({ ...saved, job: next }) }, 5000)
      } catch (cause) {
        if (controller.signal.aborted) return
        const retryable = cause instanceof ApiError && (cause.status === 0 || cause.status === 429 || cause.status >= 500)
        if (retryable && attempts < 3) {
          const delay = Math.max(5000 * 2 ** attempts, Math.min(cause.retryAfter || 0, 120) * 1000)
          setPollingError('Connection interrupted. Retrying the status check…')
          schedule(() => { void poll(saved, attempts + 1) }, delay)
        } else {
          setPollingError(`${cause instanceof Error ? cause.message : 'Could not check the job.'} Your submitted job has not been cancelled. Resume status checks when ready.`)
        }
      }
    }
    jobs.filter(needsPolling).forEach((saved) => { void poll(saved) })
    return () => { controller.abort(); timers.forEach(clearTimeout) }
    // Restart on active-set changes, not on each progress update.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIds, retryVersion, updateJob])

  async function submit(form: FormValues) {
    if (submittingRef.current) return
    setError(null)
    let body
    try { body = buildRequest(form) } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Check your inputs.')
      return
    }
    submittingRef.current = true
    setSubmitting(true)
    try {
      const job = await createVideo(body)
      const saved: SavedJob = { job, prompt: body.prompt, mode: form.mode, createdAt: Date.now() }
      setJobs((current) => [saved, ...current.filter((value) => value.job.id !== job.id)].slice(0, 20))
      setSelectedId(job.id)
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Could not submit the video.'
      const uncertain = cause instanceof ApiError && (cause.status === 0 || cause.status >= 500)
      setError(uncertain ? `${message} The request may have been accepted. Check OpenRouter activity before submitting again to avoid a duplicate charge.` : message)
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  return {
    jobs, selected, submitting, error, pollingError, submit,
    select: setSelectedId,
    retry: () => setRetryVersion((value) => value + 1),
    dismissError: () => setError(null),
  }
}
