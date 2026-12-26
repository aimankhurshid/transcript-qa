import { useEffect, useState } from 'react'
import { listVideos, type Video } from './api/client'
import { AddVideo } from './components/AddVideo'
import { AskPanel } from './components/AskPanel'

export default function App() {
  const [videos, setVideos] = useState<Video[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const selected = videos.find((v) => v.id === selectedId) ?? videos[0]

  useEffect(() => {
    listVideos().then(setVideos, (e: Error) => setError(e.message))
  }, [])

  function added(video: Video) {
    setVideos((all) => [video, ...all.filter((v) => v.id !== video.id)])
    setSelectedId(video.id)
  }

  return (
    <main>
      <h1>Transcript Q&A</h1>
      <p>Ask a question about a long video and jump to the moment that answers it.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <AddVideo onAdded={added} />
      {videos.length > 1 && (
        <>
          <label htmlFor="video">Video</label>
          <select id="video" value={selected?.id} onChange={(e) => setSelectedId(Number(e.target.value))}>
            {videos.map((v) => <option key={v.id} value={v.id}>{v.title}</option>)}
          </select>
        </>
      )}
      {selected && <AskPanel key={selected.id} video={selected} />}
    </main>
  )
}
