import { useState } from 'react'
import { Sparkles, X, Clock, Zap, CheckCircle2, Calendar } from 'lucide-react'
import { requestJson } from '../lib/api'
import type { ScheduleResponse } from '../types/api'

interface AiScheduleModalProps {
  token: string
  isOpen: boolean
  onClose: () => void
}

export function AiScheduleModal({ token, isOpen, onClose }: AiScheduleModalProps) {
  const [loading, setLoading] = useState(false)
  const [schedule, setSchedule] = useState<ScheduleResponse | null>(null)

  if (!isOpen) return null

  async function handleGenerate() {
    setLoading(true)
    try {
      const data = await requestJson<ScheduleResponse>(
        '/ai/schedule',
        { method: 'POST' },
        token
      )
      setSchedule(data)
    } catch (err) {
      console.error('Error generating schedule:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden p-6 space-y-6">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/20 border border-indigo-500/30 text-indigo-400">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">AI Smart Auto-Scheduler</h3>
              <p className="text-xs text-slate-400">Generate an optimized time-blocked schedule powered by priority telemetry.</p>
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

        {/* Modal Body */}
        {!schedule ? (
          <div className="py-8 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
              <Calendar className="w-8 h-8 text-indigo-400" />
            </div>
            <div className="max-w-md mx-auto space-y-2">
              <h4 className="text-lg font-semibold text-white">Ready to plan your peak focus day?</h4>
              <p className="text-sm text-slate-400">
                The AI will evaluate your pending tasks, deadlines, and high-priority flags to construct a balanced hourly workflow.
              </p>
            </div>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={loading}
              className="primary-action inline-flex items-center px-6 py-2.5 text-sm font-semibold rounded-xl"
            >
              {loading ? (
                <>
                  <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                  <span>Synthesizing Optimal Schedule...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 mr-2" />
                  <span>Generate AI Schedule</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-indigo-950/40 border border-indigo-800/40 text-xs text-indigo-200">
              <Sparkles className="w-4 h-4 text-indigo-400 inline-block mr-1.5" />
              <span>{schedule.summary}</span>
            </div>

            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {schedule.slots.map((slot, idx) => (
                <div
                  key={idx}
                  className={`p-3.5 rounded-xl border flex items-start gap-3 transition-colors ${
                    slot.type === 'Rest'
                      ? 'bg-emerald-950/20 border-emerald-800/30'
                      : 'bg-slate-800/40 border-slate-700/50'
                  }`}
                >
                  <div className="shrink-0 p-2 rounded-lg bg-slate-800 text-slate-300 font-mono text-xs font-semibold">
                    <Clock className="w-3.5 h-3.5 inline mr-1 text-indigo-400" />
                    <span>{slot.time}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <strong className="text-sm font-semibold text-white">{slot.title}</strong>
                      <span
                        className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded ${
                          slot.type === 'Rest' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-indigo-500/20 text-indigo-300'
                        }`}
                      >
                        {slot.type}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{slot.reason}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={handleGenerate}
                disabled={loading}
                className="secondary-action text-xs px-4 py-2"
              >
                Regenerate
              </button>
              <button
                type="button"
                onClick={onClose}
                className="primary-action text-xs px-4 py-2 flex items-center"
              >
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                <span>Apply Schedule</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
