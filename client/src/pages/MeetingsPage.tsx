import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../context/AuthContext'
import { API_BASE_URL, requestJson } from '../lib/api'
import type { Meeting } from '../types/api'

export function MeetingsPage() {
  const { token } = useAuth()
  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [title, setTitle] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return

    let cancelled = false

    async function load() {
      try {
        const response = await requestJson<{ success: boolean; meetings: Meeting[] }>('/meetings', {}, token)
        if (!cancelled) {
          setMeetings(response.meetings)
        }
      } catch (err) {
        if (!cancelled) {
          setMessage(err instanceof Error ? err.message : 'Failed to load meetings')
        }
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [token])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token || !file) {
      setMessage('Please add a title and a recording file.')
      return
    }

    setBusy(true)
    setMessage(null)

    try {
      const formData = new FormData()
      formData.append('title', title)
      formData.append('meeting', file)

      const response = await requestJson<{ meeting: Meeting }>('/meetings', {
        method: 'POST',
        body: formData,
      }, token)

      setMeetings((current) => [response.meeting, ...current])
      setTitle('')
      setFile(null)
      setMessage('Meeting uploaded successfully.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to upload meeting')
    } finally {
      setBusy(false)
    }
  }

  async function deleteMeeting(meetingId: string) {
    if (!token) return

    setBusy(true)
    setMessage(null)

    try {
      await requestJson(`/meetings/${meetingId}`, { method: 'DELETE' }, token)
      setMeetings((current) => current.filter((meeting) => meeting._id !== meetingId))
      setMessage('Meeting removed successfully.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to delete meeting')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page-stack">
      <div className="page-card page-card--hero">
        <div>
          <span className="page-card__eyebrow">Meetings</span>
          <h3>Upload recordings</h3>
          <p>Meeting files.</p>
        </div>
      </div>

      {message && <div className="page-card page-card--notice">{message}</div>}

      <div className="split-grid">
        <form className="page-card form-card" onSubmit={handleSubmit}>
          <label>
            <span>Meeting title</span>
            <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Weekly planning sync" required />
          </label>

          <label>
            <span>Recording file</span>
            <input type="file" accept="audio/*,video/*" onChange={(event) => setFile(event.target.files?.[0] ?? null)} required />
          </label>

          <p className="field-hint">Audio or video.</p>

          <div className="form-actions">
            <button type="submit" className="primary-action" disabled={busy}>
              {busy ? 'Uploading...' : 'Upload meeting'}
            </button>
            <button type="button" className="secondary-action" onClick={() => { setTitle(''); setFile(null) }}>
              Reset
            </button>
          </div>
        </form>

        <section className="page-card">
          <div className="page-card__header">
            <h3>Saved meetings</h3>
            <span>{meetings.length} items</span>
          </div>

          <div className="stack-list stack-list--tight">
            {meetings.length === 0 ? (
              <p className="empty-state">No meetings uploaded yet.</p>
            ) : (
              meetings.map((meeting) => (
                <article className="meeting-card" key={meeting._id}>
                  <div className="meeting-card__top">
                    <div>
                      <strong>{meeting.title}</strong>
                      <p>{new Date(meeting.createdAt).toLocaleString()}</p>
                    </div>
                    <a className="link-chip" href={meeting.fileUrl.startsWith('http') ? meeting.fileUrl : `${API_BASE_URL}/${meeting.fileUrl}`} target="_blank" rel="noreferrer">
                      Open file
                    </a>
                  </div>

                  <div className="meeting-card__content">
                    <div>
                      <span>Summary</span>
                      <p>{meeting.summary || 'Summary will appear after AI processing is connected.'}</p>
                    </div>
                    <div>
                      <span>Action items</span>
                      {meeting.actionItems.length > 0 ? (
                        <ul>
                          {meeting.actionItems.map((item) => <li key={item}>{item}</li>)}
                        </ul>
                      ) : (
                        <p>No action items yet.</p>
                      )}
                    </div>
                  </div>

                  <div className="task-card__actions">
                    <button type="button" className="danger-action" onClick={() => void deleteMeeting(meeting._id)} disabled={busy}>
                      Delete
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
