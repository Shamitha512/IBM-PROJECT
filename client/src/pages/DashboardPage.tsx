import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Calendar,
  Sparkles,
  Bot,
  Send,
  X,
  Plus,
  ArrowUpRight,
  ListTodo,
  AlertCircle,
  FileText,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { requestJson } from '../lib/api'
import type { DashboardData, Meeting, Task } from '../types/api'

function formatDate(value?: string) {
  if (!value) return 'No due date'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'No due date'
    : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  badgeColor,
}: {
  label: string
  value: number
  detail: string
  icon: React.ElementType
  badgeColor: string
}) {
  return (
    <article className="stat-card">
      <div className="stat-card__top">
        <div className={`stat-card__icon-box ${badgeColor}`}>
          <Icon className="w-5 h-5" />
        </div>
        <span className="stat-card__label">{label}</span>
      </div>
      <div className="stat-card__body">
        <strong className="stat-card__value">{value}</strong>
        <p className="stat-card__detail">{detail}</p>
      </div>
    </article>
  )
}

type ChatMessage = {
  id: number
  role: 'bot' | 'user'
  text: string
}

function buildSuggestion(tasks: Task[], meetings: Meeting[]) {
  const overdue = tasks.filter((task) => task.status !== 'Completed' && task.dueDate && new Date(task.dueDate) < new Date())
  const highPriority = tasks.filter((task) => task.priority === 'High' && task.status !== 'Completed')
  const unsummarizedMeetings = meetings.filter((meeting) => !meeting.summary)
  const nextTask = tasks.find((task) => task.status !== 'Completed')

  if (overdue.length > 0) {
    return `Start with "${overdue[0].title}". ${overdue.length} task(s) are overdue.`
  }

  if (highPriority.length > 0) {
    return `Focus on high priority item "${highPriority[0].title}".`
  }

  if (unsummarizedMeetings.length > 0) {
    return `Review meeting transcript for "${unsummarizedMeetings[0].title}".`
  }

  if (nextTask) {
    return `Next up: "${nextTask.title}".`
  }

  return 'All current items are clear!'
}

function hashText(value: string) {
  return value.split('').reduce((hash, character) => hash + character.charCodeAt(0), 0)
}

function pickVariant(seed: string, options: string[]) {
  return options[hashText(seed) % options.length]
}

export function DashboardPage() {
  const { token } = useAuth()
  const navigate = useNavigate()
  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [upcoming, setUpcoming] = useState<Task[]>([])
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [botOpen, setBotOpen] = useState(false)
  const [botInput, setBotInput] = useState('')
  const [botThinking, setBotThinking] = useState(false)
  const [chat, setChat] = useState<ChatMessage[]>([
    { id: 1, role: 'bot', text: 'Hello! I am your AI Workspace assistant. Ask me anything about your tasks or meetings.' },
  ])

  useEffect(() => {
    if (!token) return

    let cancelled = false

    async function load() {
      setBusy(true)
      setError(null)

      try {
        const [dashboardResponse, meetingsResponse] = await Promise.all([
          requestJson<DashboardData>('/dashboard', {}, token),
          requestJson<{ success: boolean; meetings: Meeting[] }>('/meetings', {}, token),
        ])
        if (!cancelled) {
          setDashboard(dashboardResponse)
          setUpcoming(dashboardResponse.upcomingTasks)
          setMeetings(meetingsResponse.meetings)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load dashboard')
        }
      } finally {
        if (!cancelled) setBusy(false)
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [token])

  const botSuggestion = useMemo(() => buildSuggestion(upcoming, meetings), [upcoming, meetings])

  function pushBotReply(userText: string) {
    const lowerText = userText.toLowerCase()
    const nextTask = upcoming[0]
    const nextMeeting = meetings.find((meeting) => !meeting.summary)
    const totalTasks = dashboard?.totalTasks ?? upcoming.length
    const overdueTasks = dashboard?.overdueTasks ?? 0
    const highPriorityTasks = dashboard?.highPriorityTasks ?? upcoming.filter((task) => task.priority === 'High').length
    const meetingCount = meetings.length

    if (/^(hi|hey|hello|yo|sup)\b/.test(lowerText)) {
      return pickVariant(userText, [
        `Hey! ${botSuggestion}`,
        `Hi there. You have ${highPriorityTasks} high-priority task(s) waiting.`,
        `Hello! ${meetingCount} meeting recording(s) in your vault.`,
      ])
    }

    if (lowerText.includes('today') || lowerText.includes('plan') || lowerText.includes('do now')) {
      return pickVariant(userText, [
        `Action Plan: ${overdueTasks > 0 ? `clear ${overdueTasks} overdue item(s)` : 'tackle your next active task'}.`,
        `Recommendation: ${nextTask ? `move "${nextTask.title}" forward` : 'create a new task'}.`,
        `Focus: ${highPriorityTasks > 0 ? `${highPriorityTasks} urgent task(s)` : 'work through your task queue'}.`,
      ])
    }

    if (lowerText.includes('task')) {
      return pickVariant(userText, [
        nextTask ? `Work on "${nextTask.title}" first.` : 'No pending tasks right now.',
        nextTask ? `Your next task is "${nextTask.title}".` : 'Your task list is clear.',
      ])
    }

    if (lowerText.includes('meeting')) {
      return pickVariant(userText, [
        nextMeeting ? `Review "${nextMeeting.title}" next.` : 'All meetings are summarized.',
        nextMeeting ? `Meeting "${nextMeeting.title}" is ready for review.` : 'No meeting actions pending.',
      ])
    }

    return pickVariant(userText, [
      botSuggestion,
      `Workspace status: ${totalTasks} total task(s), ${meetingCount} meeting(s).`,
      overdueTasks > 0 ? `Attention needed: ${overdueTasks} overdue task(s).` : botSuggestion,
    ])
  }

  async function handleBotSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const text = botInput.trim()
    if (!text || !token) return

    const userMessageId = Date.now()
    const botMessageId = userMessageId + 1

    setBotThinking(true)
    setBotInput('')
    setChat((current) => [...current, { id: userMessageId, role: 'user', text }])

    try {
      const response = await requestJson<{ reply: string }>('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: text,
          workspace: {
            totalTasks: dashboard?.totalTasks ?? upcoming.length,
            overdueTasks: dashboard?.overdueTasks ?? 0,
            highPriorityTasks: dashboard?.highPriorityTasks ?? upcoming.filter((task) => task.priority === 'High').length,
            upcomingTasks: upcoming.slice(0, 5).map((task) => ({
              title: task.title,
              status: task.status,
              priority: task.priority,
              dueDate: task.dueDate ?? null,
            })),
            meetings: meetings.slice(0, 5).map((meeting) => ({
              title: meeting.title,
              summary: meeting.summary ?? null,
              actionItems: meeting.actionItems,
            })),
          },
          history: chat.slice(-6).map((message) => ({
            role: message.role === 'bot' ? 'assistant' : 'user',
            text: message.text,
          })),
        }),
      }, token)

      setChat((current) => [...current, { id: botMessageId, role: 'bot', text: response.reply }])
    } catch (error) {
      setChat((current) => [...current, { id: botMessageId, role: 'bot', text: pushBotReply(text) }])
      console.error('Bot request error:', error)
    } finally {
      setBotThinking(false)
    }
  }

  if (busy) {
    return (
      <div className="loading-container">
        <div className="loading-spinner" />
        <p>Telemetry sync in progress...</p>
      </div>
    )
  }

  return (
    <div className="page-stack">
      {/* Top Banner */}
      <div className="page-card page-card--hero">
        <div className="page-card__hero-content">
          <div className="hero-badge">
            <Sparkles className="w-4 h-4 text-indigo-400 mr-1.5" />
            <span>Workspace Telemetry</span>
          </div>
          <h3>Dashboard Overview</h3>
          <p>Real-time analytics and upcoming work priority signals.</p>
        </div>
        <div className="page-card__hero-actions">
          <button type="button" className="primary-action" onClick={() => navigate('/app/tasks')}>
            <Plus className="w-4 h-4 mr-1.5" />
            <span>Manage Tasks</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="page-card page-card--error">
          <AlertCircle className="w-5 h-5 mr-2 text-rose-400 inline-block" />
          <span>{error}</span>
        </div>
      )}

      {/* Stat Cards Grid */}
      <div className="stats-grid stats-grid--route">
        <StatCard
          label="Total Tasks"
          value={dashboard?.totalTasks ?? 0}
          detail="All records in database"
          icon={ListTodo}
          badgeColor="badge-indigo"
        />
        <StatCard
          label="To Do"
          value={dashboard?.todoTasks ?? 0}
          detail="Pending execution"
          icon={Clock}
          badgeColor="badge-cyan"
        />
        <StatCard
          label="In Progress"
          value={dashboard?.inProgressTasks ?? 0}
          detail="Active development"
          icon={Calendar}
          badgeColor="badge-violet"
        />
        <StatCard
          label="Completed"
          value={dashboard?.completedTasks ?? 0}
          detail="Successfully finished"
          icon={CheckCircle2}
          badgeColor="badge-emerald"
        />
        <StatCard
          label="High Priority"
          value={dashboard?.highPriorityTasks ?? 0}
          detail="Urgent execution required"
          icon={AlertTriangle}
          badgeColor="badge-amber"
        />
        <StatCard
          label="Overdue"
          value={dashboard?.overdueTasks ?? 0}
          detail="Exceeded target timeline"
          icon={AlertCircle}
          badgeColor="badge-rose"
        />
      </div>

      {/* Split Section: Upcoming Tasks & Recent Meetings */}
      <div className="grid-2col">
        <section className="page-card">
          <div className="page-card__header">
            <div className="flex items-center gap-2">
              <ListTodo className="w-5 h-5 text-indigo-400" />
              <h3>Upcoming Tasks</h3>
            </div>
            <button type="button" className="ghost-btn" onClick={() => navigate('/app/tasks')}>
              <span>View all</span>
              <ArrowUpRight className="w-4 h-4 ml-1" />
            </button>
          </div>

          <div className="stack-list">
            {upcoming.length === 0 ? (
              <div className="empty-state">
                <CheckCircle2 className="w-8 h-8 text-slate-500 mb-2 opacity-50" />
                <p>No upcoming tasks queued.</p>
              </div>
            ) : (
              upcoming.slice(0, 5).map((task) => (
                <article className="stack-item" key={task._id}>
                  <div className="stack-item__info">
                    <div className="flex items-center gap-2">
                      <strong>{task.title}</strong>
                      <span className={`priority-pill priority-pill--${task.priority.toLowerCase()}`}>
                        {task.priority}
                      </span>
                    </div>
                    <p>{task.category} • {task.description || 'No description'}</p>
                  </div>
                  <div className="stack-item__meta">
                    <span className={`status-pill status-pill--${task.status.toLowerCase().replace(/\s+/g, '-')}`}>
                      {task.status}
                    </span>
                    <small className="flex items-center gap-1 text-slate-400">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{formatDate(task.dueDate)}</span>
                    </small>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>

        <section className="page-card">
          <div className="page-card__header">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-violet-400" />
              <h3>Recent Meetings</h3>
            </div>
            <button type="button" className="ghost-btn" onClick={() => navigate('/app/meetings')}>
              <span>Vault</span>
              <ArrowUpRight className="w-4 h-4 ml-1" />
            </button>
          </div>

          <div className="stack-list">
            {meetings.length === 0 ? (
              <div className="empty-state">
                <FileText className="w-8 h-8 text-slate-500 mb-2 opacity-50" />
                <p>No meetings uploaded yet.</p>
              </div>
            ) : (
              meetings.slice(0, 5).map((meeting) => (
                <article className="stack-item" key={meeting._id}>
                  <div className="stack-item__info">
                    <strong>{meeting.title}</strong>
                    <p>{meeting.summary ? meeting.summary.slice(0, 70) + '...' : 'Recording uploaded • Pending summary'}</p>
                  </div>
                  <div className="stack-item__meta">
                    <span className="badge badge-purple">
                      {meeting.summary ? 'Summarized' : 'Audio Saved'}
                    </span>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Floating AI Bot Assistant */}
      <div className={botOpen ? 'bot-float bot-float--open' : 'bot-float'}>
        {!botOpen ? (
          <button type="button" className="bot-float__toggle" onClick={() => setBotOpen(true)}>
            <div className="bot-avatar">
              <Bot className="w-5 h-5 text-indigo-300" />
            </div>
            <div className="bot-float__toggle-text">
              <span>AI Assistant</span>
              <small>Ask anything</small>
            </div>
          </button>
        ) : (
          <section className="page-card page-card--accent bot-float__panel">
            <div className="bot-panel">
              <div className="bot-panel__header">
                <div className="flex items-center gap-2.5">
                  <div className="bot-avatar">
                    <Bot className="w-5 h-5 text-indigo-300" />
                  </div>
                  <div>
                    <strong>AI Assistant</strong>
                    <p className="text-xs text-indigo-200/80">{botSuggestion}</p>
                  </div>
                </div>
                <button type="button" className="icon-btn" onClick={() => setBotOpen(false)}>
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="bot-chat">
                {chat.map((message) => (
                  <div
                    key={message.id}
                    className={message.role === 'bot' ? 'bot-bubble bot-bubble--bot' : 'bot-bubble bot-bubble--user'}
                  >
                    {message.text}
                  </div>
                ))}
                {botThinking && (
                  <div className="bot-bubble bot-bubble--bot bot-thinking">
                    <Sparkles className="w-4 h-4 animate-spin text-indigo-400 mr-2 inline" />
                    <span>Analyzing workspace telemetry...</span>
                  </div>
                )}
              </div>

              <form className="bot-input" onSubmit={handleBotSubmit}>
                <input
                  value={botInput}
                  onChange={(event) => setBotInput(event.target.value)}
                  placeholder="Ask about tasks or meetings..."
                  disabled={botThinking}
                />
                <button type="submit" className="primary-action primary-action--icon" disabled={botThinking || !botInput.trim()}>
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

