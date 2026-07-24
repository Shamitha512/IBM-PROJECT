import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { requestJson } from '../lib/api'
import type { DashboardData, Meeting, Task } from '../types/api'

function inferFocus(tasks: Task[]) {
  const highPriority = tasks.filter((task) => task.priority === 'High' && task.status !== 'Completed')
  const overdue = tasks.filter((task) => task.status !== 'Completed' && task.dueDate && new Date(task.dueDate) < new Date())

  return [
    `${highPriority.length} high-priority task(s) need attention`,
    `${overdue.length} task(s) are overdue or close to overdue`,
  ]
}

export function AiPage() {
  const { token } = useAuth()
  const [tasks, setTasks] = useState<Task[]>([])
  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [busy, setBusy] = useState(true)

  useEffect(() => {
    if (!token) return

    let cancelled = false

    async function load() {
      setBusy(true)
      try {
        const [dashboardResponse, tasksResponse, meetingsResponse] = await Promise.all([
          requestJson<DashboardData>('/dashboard', {}, token),
          requestJson<Task[]>('/tasks', {}, token),
          requestJson<{ success: boolean; meetings: Meeting[] }>('/meetings', {}, token),
        ])

        if (!cancelled) {
          setDashboard(dashboardResponse)
          setTasks(tasksResponse)
          setMeetings(meetingsResponse.meetings)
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

  const insights = inferFocus(tasks)
  const pendingMeetings = meetings.filter((meeting) => !meeting.summary).length

  if (busy) {
    return <div className="page-card">Loading AI workspace...</div>
  }

  return (
    <div className="page-stack">
      <div className="page-card page-card--hero">
        <div>
          <span className="page-card__eyebrow">AI Workspace</span>
          <h3>AI</h3>
          <p>Insights.</p>
        </div>
      </div>

      <div className="stats-grid stats-grid--route">
        <article className="stat-card">
          <span>Pending summaries</span>
          <strong>{pendingMeetings}</strong>
          <p>Needs summary.</p>
        </article>
        <article className="stat-card">
          <span>Upcoming tasks</span>
          <strong>{dashboard?.upcomingTasks.length ?? 0}</strong>
          <p>Next up.</p>
        </article>
        <article className="stat-card">
          <span>Active work</span>
          <strong>{dashboard?.inProgressTasks ?? 0}</strong>
          <p>In motion.</p>
        </article>
      </div>

      <div className="split-grid">
        <section className="page-card page-card--accent">
          <div className="page-card__header">
            <h3>AI signals</h3>
            <span>Signals</span>
          </div>
          <ul className="guide-list">
            {insights.map((item) => <li key={item}>{item}</li>)}
            <li>Meeting summaries can be expanded later.</li>
            <li>Spot priorities faster.</li>
          </ul>
        </section>

        <section className="page-card">
          <div className="page-card__header">
            <h3>Suggested next actions</h3>
            <span>Next</span>
          </div>
          <div className="stack-list stack-list--tight">
            <article className="stack-item">
              <div>
                <strong>Review overdue work</strong>
                <p>Start here.</p>
              </div>
            </article>
            <article className="stack-item">
              <div>
                <strong>Prepare meeting summaries</strong>
                <p>Summarize next.</p>
              </div>
            </article>
            <article className="stack-item">
              <div>
                <strong>Use AI hooks later</strong>
                <p>Automation later.</p>
              </div>
            </article>
          </div>
        </section>
      </div>
    </div>
  )
}
