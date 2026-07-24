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
