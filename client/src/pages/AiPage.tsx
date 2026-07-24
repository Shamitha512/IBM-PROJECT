import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Sparkles,
  Cpu,
  Zap,
  BrainCircuit,
  CheckCircle2,
  ArrowRight,
  Activity,
  FileText,
  ListTodo,
  Calendar,
  Layers,
  Flame,
  MessageSquare,
  ClipboardList,
  TrendingUp,
  AlertTriangle,
  Clock,
  Info,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { requestJson } from '../lib/api'
import type { DashboardData, Meeting, Task, AnalyticsData } from '../types/api'
import { AiScheduleModal } from '../components/AiScheduleModal'
import { AiDeconstructModal } from '../components/AiDeconstructModal'

// Build a fully dynamic telemetry signal list from real backend data
function buildTelemetrySignals(
  tasks: Task[],
  meetings: Meeting[],
  analytics: AnalyticsData | null,
) {
  const signals: Array<{ icon: 'zap' | 'sparkles' | 'check' | 'alert' | 'flame' | 'clock'; text: string; variant: 'amber' | 'violet' | 'emerald' | 'rose' | 'cyan' | 'indigo' }> = []

  const highPriority = tasks.filter((t) => t.priority === 'High' && t.status !== 'Completed')
  const overdue = tasks.filter((t) => t.status !== 'Completed' && t.dueDate && new Date(t.dueDate) < new Date())
  const pendingMeetings = meetings.filter((m) => !m.summary)
  const completedTasks = tasks.filter((t) => t.status === 'Completed')
  const currentStreak = analytics?.streaks.currentStreak ?? 0
  const totalAiQueries = analytics?.aiStats.totalAiQueries ?? 0
  const totalSchedules = analytics?.aiStats.totalSchedulesGenerated ?? 0

  if (overdue.length > 0) {
    signals.push({
      icon: 'alert',
      text: `${overdue.length} task(s) are past their due date — prioritize these immediately to reduce burnout risk.`,
      variant: 'rose',
    })
  }

  if (highPriority.length > 0) {
    signals.push({
      icon: 'zap',
      text: `${highPriority.length} high-priority task(s) require immediate execution focus.`,
      variant: 'amber',
    })
  }

  if (pendingMeetings.length > 0) {
    signals.push({
      icon: 'sparkles',
      text: `${pendingMeetings.length} meeting recording(s) are queued for AI summarization and action item extraction.`,
      variant: 'violet',
    })
  } else if (meetings.length > 0) {
    signals.push({
      icon: 'check',
      text: `All ${meetings.length} meeting recording(s) have been summarized and action items extracted.`,
      variant: 'emerald',
    })
  }

  if (currentStreak > 0) {
    signals.push({
      icon: 'flame',
      text: `Active work streak: ${currentStreak} consecutive day(s). Keep the momentum going!`,
      variant: 'amber',
    })
  }

  if (totalAiQueries > 0) {
    signals.push({
      icon: 'sparkles',
      text: `AI core has processed ${totalAiQueries} workspace quer${totalAiQueries === 1 ? 'y' : 'ies'} and ${totalSchedules} schedule plan(s) for this account.`,
      variant: 'indigo',
    })
  } else {
    signals.push({
      icon: 'sparkles',
      text: 'Meeting summaries and action items are automatically derived from audio transcripts via AI core.',
      variant: 'violet',
    })
  }

  if (completedTasks.length > 0) {
    const pct = tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 100) : 0
    signals.push({
      icon: 'check',
      text: `Task completion rate: ${pct}% (${completedTasks.length} of ${tasks.length} tasks finished).`,
      variant: 'emerald',
    })
  }

  if (signals.length === 0) {
    signals.push({
      icon: 'sparkles',
      text: 'Workspace is clean. Add tasks and meetings to start receiving AI telemetry signals.',
      variant: 'indigo',
    })
  }

  return signals
}

// Build contextual suggested next actions based on real workspace state
function buildSuggestedActions(
  tasks: Task[],
  meetings: Meeting[],
  analytics: AnalyticsData | null,
) {
  const actions: Array<{ title: string; description: string; route?: string; action?: 'schedule' | 'deconstruct'; badge: string; badgeColor: string }> = []

  const overdue = tasks.filter((t) => t.status !== 'Completed' && t.dueDate && new Date(t.dueDate) < new Date())
  const pendingMeetings = meetings.filter((m) => !m.summary)
  const highPriority = tasks.filter((t) => t.priority === 'High' && t.status !== 'Completed')
  const inProgress = tasks.filter((t) => t.status === 'In Progress')
  const totalSchedules = analytics?.aiStats.totalSchedulesGenerated ?? 0

  if (overdue.length > 0) {
    actions.push({
      title: `Clear ${overdue.length} Overdue Task${overdue.length > 1 ? 's' : ''}`,
      description: `"${overdue[0].title}"${overdue.length > 1 ? ` and ${overdue.length - 1} more` : ''} — overdue tasks spike burnout risk.`,
      route: '/app/tasks',
      badge: 'Urgent',
      badgeColor: 'badge-rose',
    })
  }

  if (pendingMeetings.length > 0) {
    actions.push({
      title: `Process ${pendingMeetings.length} Pending Meeting${pendingMeetings.length > 1 ? 's' : ''}`,
      description: `"${pendingMeetings[0].title}" is waiting for AI transcript summarization.`,
      route: '/app/meetings',
      badge: 'AI Ready',
      badgeColor: 'badge-violet',
    })
  }

  if (highPriority.length > 0 || totalSchedules === 0) {
    actions.push({
      title: 'Generate AI Auto-Schedule',
      description: `Create a time-blocked daily plan from your ${tasks.filter((t) => t.status !== 'Completed').length} pending task(s).`,
      action: 'schedule',
      badge: totalSchedules === 0 ? 'New' : `Used ${totalSchedules}x`,
      badgeColor: 'badge-amber',
    })
  }

  if (inProgress.length > 0) {
    actions.push({
      title: `Deconstruct: "${inProgress[0].title}"`,
      description: 'Break this in-progress task into atomic steps for faster execution.',
      action: 'deconstruct',
      badge: 'AI Suggest',
      badgeColor: 'badge-cyan',
    })
  } else if (tasks.filter((t) => t.status !== 'Completed').length > 0) {
    actions.push({
      title: 'Deconstruct Complex Objectives',
      description: 'Break large projects into manageable steps with time estimates.',
      action: 'deconstruct',
      badge: 'AI Tool',
      badgeColor: 'badge-cyan',
    })
  }

  actions.push({
    title: 'View Activity & Heatmap Telemetry',
    description: 'Check your contribution grid, streak data, and focus score analytics.',
    route: '/app/analytics',
    badge: 'Analytics',
    badgeColor: 'badge-indigo',
  })

  return actions.slice(0, 4)
}

const SIGNAL_ICON_MAP = {
  zap: Zap,
  sparkles: Sparkles,
  check: CheckCircle2,
  alert: AlertTriangle,
  flame: Flame,
  clock: Clock,
} as const

const SIGNAL_COLOR_MAP = {
  amber: 'text-amber-400',
  violet: 'text-violet-400',
  emerald: 'text-emerald-400',
  rose: 'text-rose-400',
  cyan: 'text-cyan-400',
  indigo: 'text-indigo-400',
} as const

export function AiPage() {
  const { token } = useAuth()
  const navigate = useNavigate()
  const [tasks, setTasks] = useState<Task[]>([])
  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [scheduleModalOpen, setScheduleModalOpen] = useState(false)
  const [deconstructModalOpen, setDeconstructModalOpen] = useState(false)

  const loadData = async () => {
    if (!token) return
    setBusy(true)
    setError(null)
    try {
      const [dashboardResponse, tasksResponse, meetingsResponse, analyticsResponse] = await Promise.all([
        requestJson<DashboardData>('/dashboard', {}, token),
        requestJson<Task[]>('/tasks', {}, token),
        requestJson<{ success: boolean; meetings: Meeting[] }>('/meetings', {}, token),
        requestJson<AnalyticsData>('/analytics', {}, token).catch(() => null),
      ])

      setDashboard(dashboardResponse)
      setTasks(tasksResponse)
      setMeetings(meetingsResponse.meetings)
      setAnalytics(analyticsResponse)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load AI workspace data')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [token])

  const pendingMeetings = meetings.filter((m) => !m.summary).length
  const telemetrySignals = buildTelemetrySignals(tasks, meetings, analytics)
  const suggestedActions = buildSuggestedActions(tasks, meetings, analytics)

  if (busy) {
    return (
      <div className="loading-container">
        <div className="loading-spinner" />
        <p>Connecting to AI Workspace Engine & Telemetry Core...</p>
      </div>
    )
  }

  return (
    <div className="page-stack">
      {/* Hero Header */}
      <div className="page-card page-card--hero">
        <div className="page-card__hero-content">
          <div className="hero-badge">
            <Sparkles className="w-4 h-4 text-violet-400 mr-1.5" />
            <span>AI Neural Core & Telemetry</span>
          </div>
          <h3>Workspace Intelligence & Automation</h3>
          <p>Automated schedule planning, task deconstruction, meeting summaries, and focus analytics.</p>
        </div>
        <div className="page-card__hero-actions flex gap-2">
          <button
            type="button"
            className="primary-action flex items-center gap-1.5"
            onClick={() => setScheduleModalOpen(true)}
          >
            <Calendar className="w-4 h-4" />
            <span>AI Schedule</span>
          </button>
          <button
            type="button"
            className="secondary-action flex items-center gap-1.5"
            onClick={() => setDeconstructModalOpen(true)}
          >
            <Layers className="w-4 h-4" />
            <span>AI Deconstruct</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="page-card page-card--error">
          <Info className="w-4 h-4 inline mr-2 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Stats Grid — all from backend */}
      <div className="stats-grid stats-grid--route">
        <article className="stat-card">
          <div className="stat-card__top">
            <div className="stat-card__icon-box badge-violet">
              <FileText className="w-5 h-5" />
            </div>
            <span className="stat-card__label">Pending Summaries</span>
          </div>
          <div className="stat-card__body">
            <strong className="stat-card__value">{pendingMeetings}</strong>
            <p className="stat-card__detail">Recordings waiting for AI processing</p>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-card__top">
            <div className="stat-card__icon-box badge-indigo">
              <ListTodo className="w-5 h-5" />
            </div>
            <span className="stat-card__label">Upcoming Tasks</span>
          </div>
          <div className="stat-card__body">
            <strong className="stat-card__value">{dashboard?.upcomingTasks.length ?? 0}</strong>
            <p className="stat-card__detail">Next items queued in pipeline</p>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-card__top">
            <div className="stat-card__icon-box badge-emerald">
              <Flame className="w-5 h-5" />
            </div>
            <span className="stat-card__label">Current Streak</span>
          </div>
          <div className="stat-card__body">
            <strong className="stat-card__value">{analytics?.streaks.currentStreak ?? 0} Days</strong>
            <p className="stat-card__detail">Active work streak</p>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-card__top">
            <div className="stat-card__icon-box badge-amber">
              <MessageSquare className="w-5 h-5" />
            </div>
            <span className="stat-card__label">AI Queries</span>
          </div>
          <div className="stat-card__body">
            <strong className="stat-card__value">{analytics?.aiStats.totalAiQueries ?? 0}</strong>
            <p className="stat-card__detail">Total AI core interactions</p>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-card__top">
            <div className="stat-card__icon-box badge-cyan">
              <Calendar className="w-5 h-5" />
            </div>
            <span className="stat-card__label">Schedules Generated</span>
          </div>
          <div className="stat-card__body">
            <strong className="stat-card__value">{analytics?.aiStats.totalSchedulesGenerated ?? 0}</strong>
            <p className="stat-card__detail">AI auto-schedule runs</p>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-card__top">
            <div className="stat-card__icon-box badge-rose">
              <ClipboardList className="w-5 h-5" />
            </div>
            <span className="stat-card__label">Deconstructs Run</span>
          </div>
          <div className="stat-card__body">
            <strong className="stat-card__value">{analytics?.aiStats.totalDeconstructsRun ?? 0}</strong>
            <p className="stat-card__detail">Task breakdown operations</p>
          </div>
        </article>
      </div>

      {/* AI Quick Tools Panel */}
      <div className="grid-2col">
        <section className="page-card page-card--accent">
          <div className="page-card__header flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" />
              <h3>AI Daily Schedule Planner</h3>
            </div>
            <span className="badge badge-amber">
              {analytics?.aiStats.totalSchedulesGenerated
                ? `${analytics.aiStats.totalSchedulesGenerated}x Used`
                : 'Smart Planner'}
            </span>
          </div>
          <p className="text-sm text-slate-300 mb-4">
            Automatically organize your {tasks.filter(t => t.status !== 'Completed').length} pending task(s) into an optimized time-blocked hourly schedule with focus breaks to maximize productivity and avoid burnout.
          </p>
          <button
            type="button"
            className="primary-action w-full py-2.5 flex items-center justify-center text-sm font-semibold rounded-xl"
            onClick={() => setScheduleModalOpen(true)}
          >
            <Calendar className="w-4 h-4 mr-2" />
            <span>Open AI Auto-Scheduler</span>
          </button>
        </section>

        <section className="page-card">
          <div className="page-card__header flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-cyan-400" />
              <h3>AI Task Deconstructor</h3>
            </div>
            <span className="badge badge-cyan">
              {analytics?.aiStats.totalDeconstructsRun
                ? `${analytics.aiStats.totalDeconstructsRun}x Used`
                : 'Sub-task Breakdown'}
            </span>
          </div>
          <p className="text-sm text-slate-300 mb-4">
            Break down complex or overwhelming projects into bite-sized subtasks with duration estimates, and add them directly to your workspace queue.
            {tasks.filter(t => t.status === 'In Progress').length > 0 && (
              <> <span className="text-cyan-400 font-medium">{tasks.filter(t => t.status === 'In Progress').length} in-progress task(s)</span> are ready to deconstruct.</>
            )}
          </p>
          <button
            type="button"
            className="secondary-action w-full py-2.5 flex items-center justify-center text-sm font-semibold rounded-xl"
            onClick={() => setDeconstructModalOpen(true)}
          >
            <Layers className="w-4 h-4 mr-2 text-cyan-400" />
            <span>Deconstruct Any Objective</span>
          </button>
        </section>
      </div>

      {/* Insights & Next Actions Grid */}
      <div className="grid-2col">
        {/* Dynamic AI Telemetry Signals */}
        <section className="page-card page-card--accent">
          <div className="page-card__header flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BrainCircuit className="w-5 h-5 text-indigo-300" />
              <h3>AI Telemetry Signals</h3>
            </div>
            <span className="badge badge-indigo">Live • {analytics?.aiStats.totalLogsTracked ?? 0} Logs</span>
          </div>

          <ul className="guide-list">
            {telemetrySignals.map((signal, idx) => {
              const Icon = SIGNAL_ICON_MAP[signal.icon]
              const colorClass = SIGNAL_COLOR_MAP[signal.variant]
              return (
                <li key={idx} className="flex items-start gap-2.5">
                  <Icon className={`w-4 h-4 ${colorClass} mt-0.5 shrink-0`} />
                  <span>{signal.text}</span>
                </li>
              )
            })}
          </ul>

          {/* 7-day AI activity mini-chart */}
          {analytics?.aiStats.recentAiActivity && analytics.aiStats.recentAiActivity.some(d => d.count > 0) && (
            <div className="mt-4 pt-3 border-t border-slate-800/60">
              <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-2">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>7-Day AI Activity</span>
              </div>
              <div className="flex items-end gap-1 h-8">
                {analytics.aiStats.recentAiActivity.map((d, idx) => {
                  const max = Math.max(...analytics.aiStats.recentAiActivity.map(x => x.count), 1)
                  const h = Math.max(10, Math.round((d.count / max) * 100))
                  return (
                    <div
                      key={idx}
                      className="flex-1 bg-gradient-to-t from-indigo-600 to-violet-400 rounded-sm opacity-80"
                      style={{ height: `${h}%` }}
                      title={`${d.date}: ${d.count} AI action(s)`}
                    />
                  )
                })}
              </div>
            </div>
          )}
        </section>

        {/* Dynamic Suggested Next Actions */}
        <section className="page-card">
          <div className="page-card__header">
            <div className="flex items-center gap-2">
              <Cpu className="w-5 h-5 text-cyan-400" />
              <h3>Suggested Next Actions</h3>
            </div>
          </div>

          <div className="stack-list">
            {suggestedActions.map((action, idx) => (
              <article
                key={idx}
                className="stack-item cursor-pointer"
                onClick={() => {
                  if (action.route) navigate(action.route)
                  else if (action.action === 'schedule') setScheduleModalOpen(true)
                  else if (action.action === 'deconstruct') setDeconstructModalOpen(true)
                }}
              >
                <div className="stack-item__info">
                  <div className="flex items-center gap-2">
                    <strong>{action.title}</strong>
                    <span className={`badge ${action.badgeColor} text-[10px] px-1.5 py-0.5`}>{action.badge}</span>
                  </div>
                  <p>{action.description}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </article>
            ))}
          </div>

          {/* Avg daily AI usage */}
          {analytics && analytics.aiStats.avgDailyAiUsage > 0 && (
            <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center gap-2 text-xs text-slate-400">
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              <span>Avg. {analytics.aiStats.avgDailyAiUsage} AI action(s) per active day</span>
            </div>
          )}
        </section>
      </div>

      {/* AI Modals */}
      {token && (
        <>
          <AiScheduleModal
            token={token}
            isOpen={scheduleModalOpen}
            onClose={() => setScheduleModalOpen(false)}
          />
          <AiDeconstructModal
            token={token}
            isOpen={deconstructModalOpen}
            onClose={() => setDeconstructModalOpen(false)}
            tasks={tasks}
            onSubtaskAdded={loadData}
          />
        </>
      )}
    </div>
  )
}
