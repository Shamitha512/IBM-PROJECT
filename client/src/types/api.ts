export type TaskStatus = 'Todo' | 'In Progress' | 'Completed'
export type TaskPriority = 'Low' | 'Medium' | 'High'

export interface User {
  _id: string
  name: string
  email: string
  avatar?: string
}

export interface Task {
  _id: string
  title: string
  description?: string
  category: string
  priority: TaskPriority
  status: TaskStatus
  dueDate?: string
  completed: boolean
  createdAt: string
  updatedAt: string
}

export interface Meeting {
  _id: string
  title: string
  fileUrl: string
  transcript: string
  summary: string
  actionItems: string[]
  createdAt: string
  updatedAt: string
}

export interface DashboardData {
  totalTasks: number
  todoTasks: number
  inProgressTasks: number
  completedTasks: number
  highPriorityTasks: number
  overdueTasks: number
  dueTodayTasks: number
  upcomingTasks: Task[]
}

export interface AuthResponse {
  success: boolean
  token: string
  user: User
}

export interface HeatmapDay {
  date: string
  count: number
  level: 0 | 1 | 2 | 3 | 4
  details: {
    tasks: number
    meetings: number
    ai: number
  }
  isReal?: boolean
}

export interface StreaksData {
  currentStreak: number
  longestStreak: number
  totalActiveDays: number
  totalContributions: number
}

export interface FocusMetrics {
  focusScore: number
  burnoutRisk: 'Low' | 'Moderate' | 'High'
  completedTasks: number
  totalTasks: number
  overdueCount: number
  highPriorityCount: number
  meetingsProcessed: number
  pendingMeetingSummaries: number
}

export interface HourlyDistributionItem {
  hour: string
  intensity: number
  isReal?: boolean
  rawCount?: number
}

export interface CategoryBreakdownItem {
  category: string
  total: number
  completed: number
}

export interface WeeklyVelocityItem {
  day: string
  date: string
  count: number
  isReal?: boolean
}

export interface AiStats {
  totalAiQueries: number
  totalSchedulesGenerated: number
  totalDeconstructsRun: number
  avgDailyAiUsage: number
  recentAiActivity: Array<{ date: string; count: number }>
  totalLogsTracked: number
}

export interface AnalyticsData {
  success: boolean
  heatmap: HeatmapDay[]
  isBootstrapped: boolean
  realActivityDays: number
  streaks: StreaksData
  focusMetrics: FocusMetrics
  hourlyDistribution: HourlyDistributionItem[]
  categoryBreakdown: CategoryBreakdownItem[]
  recentWeeklyVelocity: WeeklyVelocityItem[]
  aiStats: AiStats
}

export interface ScheduleSlot {
  time: string
  title: string
  type: string
  priority?: string
  category?: string
  reason: string
}

export interface ScheduleResponse {
  success: boolean
  summary: string
  slots: ScheduleSlot[]
}

export interface SubtaskItem {
  title: string
  priority: 'Low' | 'Medium' | 'High'
  category: string
  duration: string
}

export interface DeconstructResponse {
  success: boolean
  originalTask: string
  suggestedSubtasks: SubtaskItem[]
  totalEstimatedTime: string
}
