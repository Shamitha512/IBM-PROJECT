import { useState } from 'react'
import { Sparkles, X, Plus, Layers, Clock, CheckCircle } from 'lucide-react'
import { requestJson } from '../lib/api'
import type { DeconstructResponse, Task } from '../types/api'

interface AiDeconstructModalProps {
  token: string
  isOpen: boolean
  onClose: () => void
  tasks: Task[]
  onSubtaskAdded?: () => void
}

export function AiDeconstructModal({ token, isOpen, onClose, tasks, onSubtaskAdded }: AiDeconstructModalProps) {
  const [selectedTaskId, setSelectedTaskId] = useState<string>('')
  const [customTitle, setCustomTitle] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<DeconstructResponse | null>(null)
  const [addingIndex, setAddingIndex] = useState<number | null>(null)
  const [addedIndices, setAddedIndices] = useState<Set<number>>(new Set())

  if (!isOpen) return null

  async function handleDeconstruct() {
    const titleToUse = selectedTaskId
      ? tasks.find((t) => t._id === selectedTaskId)?.title
      : customTitle.trim()

    if (!titleToUse) return

    setLoading(true)
    setAddedIndices(new Set())

    try {
      const response = await requestJson<DeconstructResponse>(
        '/ai/deconstruct',
        {
          method: 'POST',
          body: JSON.stringify({
            taskId: selectedTaskId || undefined,
            title: titleToUse,
          }),
        },
        token
      )
      setResult(response)
    } catch (err) {
      console.error('Error deconstructing task:', err)
    } finally {
      setLoading(false)
    }
  }

  async function handleAddSubtask(subtask: { title: string; priority: string; category: string }, index: number) {
    setAddingIndex(index)
    try {
      await requestJson(
        '/tasks',
        {
          method: 'POST',
          body: JSON.stringify({
            title: subtask.title,
            description: `Subtask generated via AI Deconstruct for: ${result?.originalTask}`,
            category: subtask.category || 'Deconstructed Step',
            priority: subtask.priority || 'Medium',
            status: 'Todo',
          }),
        },
        token
      )
      setAddedIndices((prev) => new Set(prev).add(index))
      if (onSubtaskAdded) onSubtaskAdded()
    } catch (err) {
      console.error('Error adding subtask:', err)
    } finally {
      setAddingIndex(null)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/20 border border-cyan-500/30 text-cyan-400">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">AI Smart Task Deconstructor</h3>
              <p className="text-xs text-slate-400">Deconstruct complex objectives into actionable, bite-sized micro-tasks.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Input Form */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Select an existing task to deconstruct:</label>
            <select
              value={selectedTaskId}
              onChange={(e) => {
                setSelectedTaskId(e.target.value)
                if (e.target.value) setCustomTitle('')
              }}
              className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500"
            >
              <option value="">-- Choose from your active workspace tasks --</option>
              {tasks.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.title} ({t.priority} priority)
                </option>
              ))}
            </select>
          </div>

          {!selectedTaskId && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Or enter a custom project objective:</label>
              <input
                type="text"
                placeholder="e.g. Implement full-stack user profile & activity analytics..."
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          )}

          <button
            type="button"
            onClick={handleDeconstruct}
            disabled={loading || (!selectedTaskId && !customTitle.trim())}
            className="primary-action w-full py-2.5 flex items-center justify-center text-sm font-semibold rounded-xl"
          >
            {loading ? (
              <>
                <Sparkles className="w-4 h-4 mr-2 animate-spin text-cyan-300" />
                <span>Deconstructing Steps with AI...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2 text-cyan-300" />
                <span>Deconstruct Objective</span>
              </>
            )}
          </button>
        </div>

        {/* Results View */}
        {result && (
          <div className="space-y-4 pt-4 border-t border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Objective: <strong className="text-white">{result.originalTask}</strong></span>
              <span className="flex items-center gap-1 font-mono text-cyan-400">
                <Clock className="w-3.5 h-3.5" />
                Est. {result.totalEstimatedTime}
              </span>
            </div>

            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {result.suggestedSubtasks.map((sub, idx) => {
                const isAdded = addedIndices.has(idx)
                return (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <strong className="text-sm text-white font-medium block">{sub.title}</strong>
                      <div className="flex items-center gap-2 text-[11px] text-slate-400">
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">{sub.category}</span>
                        <span>⏱️ {sub.duration}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAddSubtask(sub, idx)}
                      disabled={isAdded || addingIndex === idx}
                      className={`text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors ${
                        isAdded
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'secondary-action'
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Added to Tasks</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Task</span>
                        </>
                      )}
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
