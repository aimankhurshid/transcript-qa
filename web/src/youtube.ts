/** Accepts a watch, share, shorts or live link, or a bare id. */
export function parseYoutubeId(input: string): string | null {
  const text = input.trim()
  if (/^[\w-]{11}$/.test(text)) return text
  let url: URL
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`)
  } catch {
    return null
  }
  const host = url.hostname.replace(/^(www|m|music)\./, '')
  const path = url.pathname.split('/').filter(Boolean)
  let id: string | null = null
  if (host === 'youtu.be' && path.length === 1) id = path[0]
  else if (host === 'youtube.com' && path.length === 1 && path[0] === 'watch') id = url.searchParams.get('v')
  else if (host === 'youtube.com' && path.length === 2 && ['shorts', 'live', 'embed'].includes(path[0])) id = path[1]
  else if (host === 'youtube-nocookie.com' && path.length === 2 && path[0] === 'embed') id = path[1]
  return id && /^[\w-]{11}$/.test(id) ? id : null
}

export function formatTime(seconds: number): string {
  const s = Math.floor(seconds)
  const pad = (n: number) => String(n).padStart(2, '0')
  const h = Math.floor(s / 3600)
  const m = Math.floor(s / 60) % 60
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`
}
