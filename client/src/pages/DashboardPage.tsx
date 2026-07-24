import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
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

function StatCard({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <article className="stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <p>{detail}</p>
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
    return `Start with ${overdue[0].title}. ${overdue.length} task(s) are overdue.`
  }

  if (highPriority.length > 0) {
    return `Focus on ${highPriority[0].title} first.`
  }

  if (unsummarizedMeetings.length > 0) {
    return `Summarize ${unsummarizedMeetings[0].title} next.`
  }

  if (nextTask) {
    return `Next up: ${nextTask.title}.`
  }

  return 'You are clear for now.'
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
  const [botOpen, setBotOpen] = useState(true)
  const [botInput, setBotInput] = useState('')
  const [botThinking, setBotThinking] = useState(false)
  const [chat, setChat] = useState<ChatMessage[]>([
    { id: 1, role: 'bot', text: 'Tell me what you want to handle.' },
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
        `Hey. ${botSuggestion}`,
        `Hi. ${highPriorityTasks} high-priority task(s) are waiting.`,
        `Hello. ${meetingCount} meeting(s) are in your workspace.`,
      ])
    }

    if (lowerText.includes('today') || lowerText.includes('plan') || lowerText.includes('do now')) {
      return pickVariant(userText, [
        `Today: ${overdueTasks > 0 ? `clear ${overdueTasks} overdue item(s)` : 'start with your next task'}.`,
        `Plan: ${nextTask ? `move ${nextTask.title}` : 'pick one task and finish it'}.`,
        `Focus on ${highPriorityTasks > 0 ? `${highPriorityTasks} urgent item(s)` : 'one task at a time'}.`,
      ])
    }

    if (lowerText.includes('task')) {
      return pickVariant(userText, [
        nextTask ? `Work on ${nextTask.title} first.` : 'No active tasks right now.',
        nextTask ? `Your next task is ${nextTask.title}.` : 'Task list looks clear.',
        nextTask ? `${nextTask.title} is the next move.` : 'Nothing is waiting in tasks.',
      ])
    }

    if (lowerText.includes('meeting')) {
      return pickVariant(userText, [
        nextMeeting ? `Review ${nextMeeting.title} next.` : 'All meetings look clear.',
        nextMeeting ? `${nextMeeting.title} still needs a summary.` : 'No meeting needs attention right now.',
        nextMeeting ? `You can summarize ${nextMeeting.title} now.` : 'Meeting queue is empty.',
      ])
    }

    if (lowerText.includes('priority') || lowerText.includes('urgent')) {
      const urgent = upcoming.find((task) => task.priority === 'High')
      return pickVariant(userText, [
        urgent ? `Urgent item: ${urgent.title}.` : 'No urgent task is standing out.',
        urgent ? `High priority: ${urgent.title}.` : 'Nothing urgent is flagged right now.',
        urgent ? `Start with ${urgent.title}.` : 'Your high priority list is clear.',
      ])
    }

    if (lowerText.includes('summary') || lowerText.includes('summarize')) {
      return pickVariant(userText, [
        nextMeeting ? `${nextMeeting.title} needs a summary.` : 'No meeting summary is pending.',
        meetingCount > 0 ? `${meetingCount} meeting(s) are stored. Pick one to summarize.` : 'No meetings yet.',
        nextMeeting ? `Summarize ${nextMeeting.title} to keep things moving.` : 'Summary queue is empty.',
      ])
    }

    if (lowerText.includes('count') || lowerText.includes('stats') || lowerText.includes('how many')) {
      return pickVariant(userText, [
        `You have ${totalTasks} task(s), ${meetingCount} meeting(s), and ${overdueTasks} overdue item(s).`,
        `Workspace totals: ${totalTasks} task(s) and ${meetingCount} meeting(s).`,
        `Right now there are ${highPriorityTasks} high-priority task(s).`,
      ])
    }

    return pickVariant(userText, [
      botSuggestion,
      `I’m tracking ${totalTasks} task(s) and ${meetingCount} meeting(s).`,
      overdueTasks > 0 ? `There are ${overdueTasks} overdue item(s) I would clear first.` : botSuggestion,
      highPriorityTasks > 0 ? `I see ${highPriorityTasks} urgent task(s) to handle.` : botSuggestion,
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
      console.error('Bot request failed:', error)
    } finally {
      setBotThinking(false)
    }
  }

  if (busy) {
    return <div className="page-card">Loading dashboard...</div>
  }

  return (
    <div className="page-stack">
      <div className="page-card page-card--hero">
        <div>
          <span className="page-card__eyebrow">Dashboard</span>
          <h3>Overview</h3>
          <p>Current work at a glance.</p>
        </div>
        <button type="button" className="secondary-action" onClick={() => navigate('/app/tasks')}>
          Open tasks
        </button>
      </div>

      {error && <div className="page-card page-card--error">{error}</div>}

      <div className="stats-grid stats-grid--route">
        <StatCard label="Total tasks" value={dashboard?.totalTasks ?? 0} detail="All records in your workspace" />
        <StatCard label="Todo" value={dashboard?.todoTasks ?? 0} detail="Waiting to be started" />
        <StatCard label="In progress" value={dashboard?.inProgressTasks ?? 0} detail="Active work items" />
        <StatCard label="Completed" value={dashboard?.completedTasks ?? 0} detail="Finished work" />
        <StatCard label="High priority" value={dashboard?.highPriorityTasks ?? 0} detail="Requires attention" />
        <StatCard label="Overdue" value={dashboard?.overdueTasks ?? 0} detail="Past due and unfinished" />
      </div>

      <div className="split-grid">
        <section className="page-card">
          <div className="page-card__header">
            <h3>Upcoming tasks</h3>
            <span>{upcoming.length} items</span>
          </div>
          <div className="stack-list stack-list--tight">
            {upcoming.length === 0 ? (
              <p className="empty-state">No upcoming tasks yet.</p>
            ) : (
              upcoming.map((task) => (
                <article className="stack-item" key={task._id}>
                  <div>
                    <strong>{task.title}</strong>
                    <p>{task.category}</p>
                  </div>
                  <div className="stack-item__meta">
                    <span className="status-pill">{task.status}</span>
                    <small>{formatDate(task.dueDate)}</small>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </div>

      <div className={botOpen ? 'bot-float bot-float--open' : 'bot-float'}>
        <button type="button" className="bot-float__toggle" onClick={() => setBotOpen((current) => !current)}>
          <span className="bot-avatar">MG</span>
          <span>ManageMe Bot</span>
        </button>

        {botOpen && (
          <section className="page-card page-card--accent bot-float__panel">
            <div className="bot-panel">
              <div className="bot-panel__header">
                <div className="bot-avatar">MG</div>
                <div>
                  <strong>ManageMe Bot</strong>
                  <p>{botSuggestion}</p>
                </div>
                <button type="button" className="toggle-chip" onClick={() => setBotOpen(false)}>
                  Close
                </button>
              </div>

              {botThinking && <div className="bot-thinking">Thinking...</div>}

              <div className="bot-chat">
                {chat.map((message) => (
                  <div key={message.id} className={message.role === 'bot' ? 'bot-bubble bot-bubble--bot' : 'bot-bubble bot-bubble--user'}>
                    {message.text}
                  </div>
                ))}
              </div>

              <form className="bot-input" onSubmit={handleBotSubmit}>
                <input
                  value={botInput}
                  onChange={(event) => setBotInput(event.target.value)}
                  placeholder="Ask about tasks or meetings"
                  disabled={botThinking}
                />
                <button type="submit" className="primary-action" disabled={botThinking}>
                  {botThinking ? '...' : 'Send'}
                </button>
              </form>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
