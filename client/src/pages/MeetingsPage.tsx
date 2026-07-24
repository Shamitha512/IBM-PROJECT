import { useEffect, useState, type FormEvent } from 'react'
import {
  Video,
  UploadCloud,
  FileAudio,
  Trash2,
  ExternalLink,
  Sparkles,
  Clock,
  ListCheck,
  Volume2,
  FileText,
} from 'lucide-react'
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
      setMessage('Please specify a title and select a recording file.')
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
      setMessage('Meeting recording uploaded and saved to Cloud Vault successfully.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to upload meeting recording')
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
      setMessage('Meeting deleted successfully.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to delete meeting')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page-stack">
      <div className="page-card page-card--hero">
        <div className="page-card__hero-content">
          <div className="hero-badge">
            <Video className="w-4 h-4 text-violet-400 mr-1.5" />
            <span>Cloud Vault</span>
          </div>
          <h3>Meeting Recording Management</h3>
          <p>Upload meeting audio/video files for automated transcription and summary extraction.</p>
        </div>
      </div>

      {message && (
        <div className="page-card page-card--notice flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>{message}</span>
        </div>
      )}

      <div className="grid-2col">
        {/* Upload Form */}
        <form className="page-card form-card" onSubmit={handleSubmit}>
          <div className="form-card__title">
            <UploadCloud className="w-5 h-5 text-indigo-400" />
            <h4>Upload Recording</h4>
          </div>

          <label className="input-group">
            <span>Meeting Title</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Q3 Architecture & Design Review"
              required
            />
          </label>

          <div className="input-group">
            <span>Recording File (Audio or Video)</span>
            <label className="file-dropzone">
              <UploadCloud className="w-8 h-8 text-indigo-400 mb-2 opacity-80" />
              <strong className="text-sm font-semibold">
                {file ? file.name : 'Click or Drag & Drop File Here'}
              </strong>
              <small className="text-xs text-slate-400 mt-1">
                {file ? `${(file.size / (1024 * 1024)).toFixed(2)} MB selected` : 'Supports MP3, WAV, MP4, WEBM'}
              </small>
              <input
                type="file"
                accept="audio/*,video/*"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                className="hidden-file-input"
                required
              />
            </label>
          </div>

          <div className="form-actions">
            <button type="submit" className="primary-action" disabled={busy || !file}>
              <UploadCloud className="w-4 h-4 mr-1.5" />
              <span>{busy ? 'Uploading to Vault...' : 'Upload & Process'}</span>
            </button>
            <button
              type="button"
              className="secondary-action"
              onClick={() => {
                setTitle('')
                setFile(null)
              }}
            >
              Reset
            </button>
          </div>
        </form>

        {/* Saved Meetings List */}
        <section className="page-card">
          <div className="page-card__header flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileAudio className="w-5 h-5 text-violet-400" />
              <h3>Saved Recordings ({meetings.length})</h3>
            </div>
          </div>

          <div className="stack-list">
            {meetings.length === 0 ? (
              <div className="empty-state">
                <FileAudio className="w-8 h-8 text-slate-500 mb-2 opacity-50" />
                <p>No meeting recordings uploaded yet.</p>
              </div>
            ) : (
              meetings.map((meeting) => {
                const targetUrl = meeting.fileUrl.startsWith('http')
                  ? meeting.fileUrl
                  : `${API_BASE_URL}/${meeting.fileUrl}`
                return (
                  <article className="meeting-card" key={meeting._id}>
                    <div className="meeting-card__top">
                      <div>
                        <strong className="text-base text-slate-100 flex items-center gap-2">
                          <Volume2 className="w-4 h-4 text-indigo-400 inline" />
                          <span>{meeting.title}</span>
                        </strong>
                        <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                          <Clock className="w-3.5 h-3.5 text-slate-500" />
                          <span>{new Date(meeting.createdAt).toLocaleString()}</span>
                        </p>
                      </div>
                      <a
                        className="link-chip flex items-center gap-1 text-xs"
                        href={targetUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <span>Open File</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>

                    <div className="meeting-card__content">
                      <div className="meeting-summary-box">
                        <span className="meeting-box-title flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-indigo-400" />
                          <span>AI Summary</span>
                        </span>
                        <p className="text-sm text-slate-300">
                          {meeting.summary || 'Summary pending AI model transcription.'}
                        </p>
                      </div>

                      <div className="meeting-action-items-box">
                        <span className="meeting-box-title flex items-center gap-1.5">
                          <ListCheck className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Extracted Action Items</span>
                        </span>
                        {meeting.actionItems && meeting.actionItems.length > 0 ? (
                          <ul className="action-items-list">
                            {meeting.actionItems.map((item, idx) => (
                              <li key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-slate-400 italic">No action items extracted yet.</p>
                        )}
                      </div>
                    </div>

                    <div className="meeting-card__footer pt-2 flex justify-end">
                      <button
                        type="button"
                        className="danger-action flex items-center gap-1 text-xs"
                        onClick={() => void deleteMeeting(meeting._id)}
                        disabled={busy}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove Record</span>
                      </button>
                    </div>
                  </article>
                )
              })
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

