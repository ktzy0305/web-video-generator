import { expect, test } from '@playwright/test'

const baseJob = { id: 'job-test123', status: 'pending', polling_url: 'http://127.0.0.1:8000/video-generation/job-test123/status?origin=https%3A%2F%2Feu.openrouter.ai', result_url: 'http://127.0.0.1:8000/video-generation/job-test123/result?origin=https%3A%2F%2Feu.openrouter.ai', content_urls: [] }

test('submits, polls through the proxy, and shows completed output', async ({ page }) => {
  let submissions = 0
  await page.route('**/video-generation/**', async (route) => {
    const request = route.request()
    if (request.method() === 'POST') {
      submissions++
      expect(request.postDataJSON()).toMatchObject({ prompt: 'A coastline at dawn', duration: 5, aspect_ratio: '9:16' })
      return route.fulfill({ status: 202, json: baseJob })
    }
    expect(new URL(request.url()).origin).toBe('http://127.0.0.1:5173')
    expect(new URL(request.url()).searchParams.get('origin')).toBe('https://eu.openrouter.ai')
    return route.fulfill({ json: { ...baseJob, status: 'completed', content_urls: ['http://127.0.0.1:8000/video-generation/job-test123/content?origin=https%3A%2F%2Feu.openrouter.ai&index=0'] } })
  })
  await page.goto('/')
  await page.getByLabel('Describe your video').fill('A coastline at dawn')
  await page.getByRole('button', { name: 'Generate video', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Download' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Download' })).toHaveAttribute('href', /\/video-generation\/job-test123\/content\?/)
  expect(submissions).toBe(1)
  await page.reload()
  await expect(page.getByRole('link', { name: 'Download' })).toBeVisible()
  expect(submissions).toBe(1)
})

test('image and audio inputs use references together', async ({ page }) => {
  await page.route('**/video-generation/**', async (route) => {
    if (route.request().method() === 'POST') {
      expect(route.request().postDataJSON().input_references).toEqual([
        { type: 'image_url', image_url: { url: 'https://example.com/photo.png' } },
        { type: 'audio_url', audio_url: { url: 'https://example.com/audio.mp3' } },
      ])
    }
    await route.fulfill({ json: { ...baseJob, status: 'failed', error: 'Reference could not be read.' } })
  })
  await page.goto('/')
  await page.getByRole('tab', { name: 'Image + audio', exact: true }).click()
  await page.getByLabel('Image URL', { exact: true }).fill('https://example.com/photo.png')
  await page.getByLabel('Audio URL', { exact: true }).fill('https://example.com/audio.mp3')
  await page.getByLabel('Describe your video').fill('Animate the photo to this voiceover')
  await page.getByRole('button', { name: 'Generate video', exact: true }).click()
  await expect(page.getByText('Reference could not be read.')).toBeVisible()
})

test('restores and polls an active job after a refresh', async ({ page }) => {
  await page.addInitScript((job) => {
    localStorage.setItem('frame.jobs.v1', JSON.stringify([{ job, prompt: 'Saved scene', mode: 'prompt', createdAt: Date.now() }]))
  }, baseJob)
  await page.route('**/video-generation/**', async (route) => route.fulfill({ json: { ...baseJob, status: 'in_progress', progress: 42 } }))
  await page.goto('/')
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '42')
  await expect(page.getByText('Saved scene', { exact: true })).toBeVisible()
})

test('provider errors are visible without resubmitting', async ({ page }) => {
  let count = 0
  await page.route('**/video-generation/create', async (route) => {
    count++
    await route.fulfill({ status: 402, json: { detail: { message: 'Insufficient credits' } } })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Coastal escape' }).click()
  await page.getByRole('button', { name: 'Generate video', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Insufficient credits')
  expect(count).toBe(1)
})

test('mobile layout has no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('tab', { name: 'Image + audio', exact: true }).click()
  await expect(page.getByLabel('Audio URL', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('all generation setting dropdowns show options and retain selections', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/')
  for (const [label, choice, count] of [
    ['Aspect ratio', '16:9 Landscape', 6],
    ['Resolution', '1080p Full HD', 3],
    ['Duration', '10 seconds', 7],
  ] as const) {
    const trigger = page.getByRole('combobox', { name: label, exact: true })
    await trigger.click()
    await expect(page.getByRole('option')).toHaveCount(count)
    await expect(page.getByRole('option', { name: choice, exact: true })).toBeVisible()
    const bounds = await page.getByRole('listbox').boundingBox()
    expect(bounds?.height).toBeLessThan(600)
    await page.getByRole('option', { name: choice, exact: true }).click()
    await expect(trigger).toContainText(choice)
  }
  await page.screenshot({ path: '/private/tmp/frame-studio-desktop.png', fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('combobox', { name: 'Duration', exact: true }).click()
  await expect(page.getByRole('option', { name: '30 seconds', exact: true })).toBeVisible()
  await page.getByRole('option', { name: '30 seconds', exact: true }).click()
  await page.screenshot({ path: '/private/tmp/frame-studio-mobile.png', fullPage: true })
})

test('buffers a complete MP4 when direct media streaming fails, then plays and seeks', async ({ page }) => {
  const { readFile } = await import('node:fs/promises')
  const bytes = await readFile(new URL('./fixtures/playback.mp4', import.meta.url))
  const complete = { ...baseJob, status: 'completed', content_urls: ['http://127.0.0.1:8000/video-generation/job-test123/content?index=0'] }
  await page.addInitScript((job) => {
    localStorage.setItem('frame.jobs.v1', JSON.stringify([{ job, prompt: 'A playable video', mode: 'prompt', createdAt: Date.now() }]))
  }, complete)
  let fileFetches = 0
  await page.route('**/video-generation/**/content*', async (route) => {
    if (route.request().resourceType() === 'media') return route.abort('failed')
    fileFetches++
    return route.fulfill({ contentType: 'video/mp4', body: bytes })
  })
  await page.goto('/')
  const video = page.getByLabel('Generated video', { exact: true })
  await expect(video).toHaveAttribute('src', /^blob:/)
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.readyState)).toBeGreaterThanOrEqual(2)
  await video.evaluate(async (element: HTMLVideoElement) => { element.muted = true; await element.play() })
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBeGreaterThan(0)
  await video.evaluate((element: HTMLVideoElement) => { element.pause(); element.currentTime = 0.5 })
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => !element.seeking && element.currentTime >= 0.49)).toBe(true)
  await expect(page.getByRole('link', { name: 'Download' })).toBeVisible()
  expect(fileFetches).toBe(1)
})
