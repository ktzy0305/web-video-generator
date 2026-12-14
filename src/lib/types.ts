export type Mode = 'prompt' | 'image' | 'audio' | 'image-audio' | 'video'
export type JobStatus = 'pending' | 'in_progress' | 'completed' | 'failed' | 'cancelled' | 'expired'
export type Reference =
  | { type: 'image_url'; image_url: { url: string } }
  | { type: 'audio_url'; audio_url: { url: string } }
  | { type: 'video_url'; video_url: { url: string } }

export interface GenerationRequest {
  prompt: string
  duration: number
  aspect_ratio: string
  resolution: string
  generate_audio: boolean
  frame_images?: { type: 'image_url'; image_url: { url: string }; frame_type: 'first_frame' }[]
  input_references?: Reference[]
}

export interface VideoJob {
  id: string
  polling_url: string
  result_url: string
  status: JobStatus
  content_urls: string[]
  error?: string | null
  progress?: number | null
  status_detail?: string | null
  usage?: { cost?: number } | null
  expires_at?: number | null
}

export interface SavedJob {
  job: VideoJob
  prompt: string
  mode: Mode
  createdAt: number
}

export interface FormValues {
  mode: Mode
  prompt: string
  imageUrl: string
  audioUrl: string
  videoUrl: string
  duration: string
  aspectRatio: string
  resolution: string
  generateAudio: boolean
}

export const terminal = (status: JobStatus) => ['completed', 'failed', 'cancelled', 'expired'].includes(status)
export const modeLabels: Record<Mode, string> = {
  prompt: 'Prompt to video', image: 'Image to video', audio: 'Audio to video',
  'image-audio': 'Image + audio', video: 'Video to video',
}
