import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  CheckSquare,
  Plus,
  Edit3,
  Trash2,
  Calendar,
  Tag,
  AlertCircle,
  Filter,
  RotateCcw,
  Sparkles,
  Search,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { requestJson } from '../lib/api'
import type { Task, TaskPriority, TaskStatus } from '../types/api'

const emptyTask = {
  title: '',
  description: '',
  category: 'General',
  priority: 'Medium' as TaskPriority,
  status: 'Todo' as TaskStatus,
  dueDate: '',
}

type TaskFilter = 'All' | TaskStatus

const taskFilters: TaskFilter[] = ['All', 'Todo', 'In Progress', 'Completed']
const taskPriorities: TaskPriority[] = ['Low', 'Medium', 'High']
const taskStatuses: TaskStatus[] = ['Todo', 'In Progress', 'Completed']

export function TasksPage() {
  const { token } = useAuth()
  const [tasks, setTasks] = useState<Task[]>([])
  const [filter, setFilter] = useState<TaskFilter>('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyTask)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return

    let cancelled = false

    async function load() {
      try {
        const response = await requestJson<Task[]>('/tasks', {}, token)
        if (!cancelled) {
          setTasks(response)
        }
      } catch (err) {
        if (!cancelled) {
          setMessage(err instanceof Error ? err.message : 'Failed to load tasks')
        }
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [token])

  const visibleTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesFilter = filter === 'All' || task.status === filter
      const matchesSearch =
        task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        task.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (task.description && task.description.toLowerCase().includes(searchQuery.toLowerCase()))
      return matchesFilter && matchesSearch
    })
  }, [tasks, filter, searchQuery])

  function resetForm() {
    setEditingId(null)
    setForm(emptyTask)
  }

  function startEdit(task: Task) {
    setEditingId(task._id)
    setForm({
      title: task.title,
      description: task.description ?? '',
      category: task.category,
      priority: task.priority,
      status: task.status,
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token) return

    setBusy(true)
    setMessage(null)

    try {
      const payload = {
        ...form,
        dueDate: form.dueDate || undefined,
      }

      if (editingId) {
        const response = await requestJson<{ task: Task }>(`/tasks/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        }, token)

        setTasks((current) => current.map((task) => (task._id === editingId ? response.task : task)))
        setMessage('Task updated successfully.')
      } else {
        const response = await requestJson<{ task: Task }>('/tasks', {
          method: 'POST',
          body: JSON.stringify(payload),
        }, token)

        setTasks((current) => [response.task, ...current])
        setMessage('Task created successfully.')
      }

      resetForm()
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to save task')
    } finally {
      setBusy(false)
    }
  }

  async function deleteTask(taskId: string) {
    if (!token) return

    setBusy(true)
    setMessage(null)

    try {
      await requestJson(`/tasks/${taskId}`, { method: 'DELETE' }, token)
      setTasks((current) => current.filter((task) => task._id !== taskId))
      if (editingId === taskId) {
        resetForm()
      }
      setMessage('Task deleted successfully.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to delete task')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page-stack">
      <div className="page-card page-card--hero">
        <div className="page-card__hero-content">
          <div className="hero-badge">
            <CheckSquare className="w-4 h-4 text-cyan-400 mr-1.5" />
            <span>Task Pipeline</span>
          </div>
          <h3>{editingId ? 'Edit Work Item' : 'Create New Task'}</h3>
          <p>Organize, schedule, and execute work across your workspace.</p>
        </div>
        <div className="page-card__hero-actions">
          {editingId && (
            <button type="button" className="ghost-btn" onClick={resetForm}>
              <RotateCcw className="w-4 h-4 mr-1.5" />
              <span>Cancel Edit</span>
            </button>
          )}
        </div>
      </div>

      {message && (
        <div className="page-card page-card--notice flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>{message}</span>
        </div>
      )}

      <div className="grid-2col">
        {/* Form Column */}
        <form className="page-card form-card" onSubmit={handleSubmit}>
          <div className="form-card__title">
            <Plus className="w-5 h-5 text-indigo-400" />
            <h4>{editingId ? 'Update Details' : 'Task Specification'}</h4>
          </div>

          <div className="form-grid">
            <label className="input-group">
              <span>Task Title</span>
              <input
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="e.g. Implement OAuth Flow"
                required
              />
            </label>

            <label className="input-group">
              <span>Category / Tag</span>
              <div className="input-wrapper">
                <Tag className="input-icon" />
                <input
                  value={form.category}
                  onChange={(event) => setForm({ ...form, category: event.target.value })}
                  placeholder="e.g. Engineering"
                />
              </div>
            </label>

            <label className="input-group form-grid__wide">
              <span>Description</span>
              <textarea
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                placeholder="Provide acceptance criteria or notes..."
                rows={3}
              />
            </label>

            <label className="input-group">
              <span>Priority Level</span>
              <select
                value={form.priority}
                onChange={(event) => setForm({ ...form, priority: event.target.value as TaskPriority })}
              >
                {taskPriorities.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority} Priority
                  </option>
                ))}
              </select>
            </label>

            <label className="input-group">
              <span>Current Status</span>
              <select
                value={form.status}
                onChange={(event) => setForm({ ...form, status: event.target.value as TaskStatus })}
              >
                {taskStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>

            <label className="input-group">
              <span>Target Due Date</span>
              <div className="input-wrapper">
                <Calendar className="input-icon" />
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(event) => setForm({ ...form, dueDate: event.target.value })}
                />
              </div>
            </label>
          </div>

          <div className="form-actions">
            <button type="submit" className="primary-action" disabled={busy}>
              <Plus className="w-4 h-4 mr-1.5" />
              <span>{busy ? 'Saving...' : editingId ? 'Update Task' : 'Save New Task'}</span>
            </button>
            <button type="button" className="secondary-action" onClick={resetForm}>
              <span>Reset</span>
            </button>
          </div>
        </form>

        {/* Task List Column */}
        <section className="page-card">
          <div className="page-card__header flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <div className="flex items-center gap-2">
              <Filter className="w-5 h-5 text-indigo-400" />
              <h3>Task Queue ({visibleTasks.length})</h3>
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <div className="input-wrapper input-wrapper--sm">
                <Search className="input-icon" />
                <input
                  type="text"
                  placeholder="Filter tasks..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="py-1.5 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Filter Chips */}
          <div className="filter-group mb-4">
            {taskFilters.map((item) => (
              <button
                key={item}
                type="button"
                className={filter === item ? 'filter-chip filter-chip--active' : 'filter-chip'}
                onClick={() => setFilter(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="stack-list">
            {visibleTasks.length === 0 ? (
              <div className="empty-state">
                <AlertCircle className="w-8 h-8 text-slate-500 mb-2 opacity-50" />
                <p>No tasks match the selected filter or query.</p>
              </div>
            ) : (
              visibleTasks.map((task) => (
                <article className="task-card" key={task._id}>
                  <div className="task-card__top">
                    <div className="task-card__header-info">
                      <strong className="task-card__title">{task.title}</strong>
                      <p className="task-card__desc">{task.description || 'No detailed description.'}</p>
                    </div>
                    <div className="task-card__badges">
                      <span className={`priority-pill priority-pill--${task.priority.toLowerCase()}`}>
                        {task.priority}
                      </span>
                      <span className={`status-pill status-pill--${task.status.toLowerCase().replace(/\s+/g, '-')}`}>
                        {task.status}
                      </span>
                    </div>
                  </div>

                  <div className="task-card__meta">
                    <span className="badge badge-subtle">{task.category}</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{task.dueDate ? task.dueDate.slice(0, 10) : 'No due date'}</span>
                    </span>
                  </div>

                  <div className="task-card__actions">
                    <button
                      type="button"
                      className="secondary-action secondary-action--small flex items-center gap-1"
                      onClick={() => startEdit(task)}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      className="danger-action flex items-center gap-1"
                      onClick={() => void deleteTask(task._id)}
                      disabled={busy}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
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

