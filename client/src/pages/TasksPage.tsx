import { useEffect, useMemo, useState, type FormEvent } from 'react'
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

  const visibleTasks = useMemo(() => tasks.filter((task) => filter === 'All' || task.status === filter), [tasks, filter])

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
        <div>
          <span className="page-card__eyebrow">Tasks</span>
          <h3>{editingId ? 'Edit task' : 'Create task'}</h3>
          <p>Task board.</p>
        </div>
        <button type="button" className="secondary-action" onClick={resetForm}>
          Clear form
        </button>
      </div>

      {message && <div className="page-card page-card--notice">{message}</div>}

      <div className="split-grid">
        <form className="page-card form-card" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label>
              <span>Title</span>
              <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required />
            </label>

            <label>
              <span>Category</span>
              <input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
            </label>

            <label className="form-grid__wide">
              <span>Description</span>
              <textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} rows={4} />
            </label>

            <label>
              <span>Priority</span>
              <select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value as TaskPriority })}>
                {taskPriorities.map((priority) => (
                  <option key={priority} value={priority}>{priority}</option>
                ))}
              </select>
            </label>

            <label>
              <span>Status</span>
              <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as TaskStatus })}>
                {taskStatuses.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </label>

            <label>
              <span>Due date</span>
              <input type="date" value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} />
            </label>
          </div>

          <div className="form-actions">
            <button type="submit" className="primary-action" disabled={busy}>
              {busy ? 'Saving...' : editingId ? 'Update task' : 'Create task'}
            </button>
            <button type="button" className="secondary-action" onClick={resetForm}>
              Reset
            </button>
          </div>
        </form>

        <section className="page-card">
          <div className="page-card__header page-card__header--wrap">
            <h3>Task list</h3>
            <div className="filter-group">
              {taskFilters.map((item) => (
                <button key={item} type="button" className={filter === item ? 'filter-chip filter-chip--active' : 'filter-chip'} onClick={() => setFilter(item)}>
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="stack-list stack-list--tight">
            {visibleTasks.length === 0 ? (
              <p className="empty-state">No tasks available for this filter.</p>
            ) : (
              visibleTasks.map((task) => (
                <article className="task-card" key={task._id}>
                  <div className="task-card__top">
                    <div>
                      <strong>{task.title}</strong>
                      <p>{task.description || 'No description provided.'}</p>
                    </div>
                    <div className="task-card__badges">
                      <span className={`priority-pill priority-pill--${task.priority.toLowerCase()}`}>{task.priority}</span>
                      <span className={task.completed ? 'status-pill status-pill--success' : 'status-pill'}>{task.status}</span>
                    </div>
                  </div>

                  <div className="task-card__meta">
                    <span>{task.category}</span>
                    <span>{task.dueDate ? task.dueDate.slice(0, 10) : 'No due date'}</span>
                  </div>

                  <div className="task-card__actions">
                    <button type="button" className="secondary-action secondary-action--small" onClick={() => startEdit(task)}>
                      Edit
                    </button>
                    <button type="button" className="danger-action" onClick={() => void deleteTask(task._id)} disabled={busy}>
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
