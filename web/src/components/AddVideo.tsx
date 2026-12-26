import { useState, type FormEvent } from 'react'
import { ingestVideo, type Video } from '../api/client'
import { parseYoutubeId } from '../youtube'

export function AddVideo({ onAdded }: { onAdded: (video: Video) => void }) {
  const [link, setLink] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    const id = parseYoutubeId(link)
    if (!id) return setError('That is not a YouTube link')
    setBusy(true)
    setError('')
    try {
      onAdded(await ingestVideo(id))
      setLink('')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <label htmlFor="link">Add a YouTube video</label>
      <div className="row">
        <input id="link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://youtu.be/..." />
        <button disabled={busy || !link.trim()}>{busy ? 'Reading captions...' : 'Add'}</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  )
}
