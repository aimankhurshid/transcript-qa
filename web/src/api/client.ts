export interface Video {
  id: number
  youtubeId: string
  title: string
}

export interface Source {
  id: number
  startSec: number
  endSec: number
  content: string
  score: number
}

export interface Answer {
  /** null when the API has no language model set up */
  answer: string | null
  sources: Source[]
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api${path}`, body === undefined ? undefined : {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => {
    throw new Error('Is the API running?')
  })
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error([data?.message ?? 'Is the API running?'].flat().join(', '))
  }
  return data as T
}

export const listVideos = () => request<Video[]>('/videos')
export const ingestVideo = (youtubeId: string) => request<Video>('/videos', { youtubeId })
export const askQuestion = (videoId: number, question: string) =>
  request<Answer>('/ask', { videoId, question })
