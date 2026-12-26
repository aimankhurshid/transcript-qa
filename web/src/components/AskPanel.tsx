import { useState, type FormEvent } from 'react'
import { askQuestion, type Answer, type Video } from '../api/client'
import { formatTime } from '../youtube'

export function AskPanel({ video }: { video: Video }) {
  const [question, setQuestion] = useState('')
  const [result, setResult] = useState<Answer | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setResult(null)
    try {
      setResult(await askQuestion(video.id, question.trim()))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
      <form onSubmit={submit}>
        <label htmlFor="question">Ask about "{video.title}"</label>
        <div className="row">
          <input id="question" value={question} maxLength={500} onChange={(e) => setQuestion(e.target.value)} />
          <button disabled={busy || !question.trim()}>{busy ? 'Searching...' : 'Ask'}</button>
        </div>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {result && (
        <article>
          <p className="answer">{result.answer ?? 'No answer model is set up. These are the closest moments in the video:'}</p>
          {result.sources.length > 0 && <h2>Sources</h2>}
          <ol>
            {result.sources.map((s) => (
              <li key={s.id}>
                <a
                  href={`https://www.youtube.com/watch?v=${video.youtubeId}&t=${Math.floor(s.startSec)}s`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {formatTime(s.startSec)}
                </a>{' '}
                {s.content}
              </li>
            ))}
          </ol>
        </article>
      )}
    </section>
  )
}
