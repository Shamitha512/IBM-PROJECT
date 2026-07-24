import { useMemo } from 'react'
import { Activity, Clock, ShieldAlert, Target, Award, PieChart } from 'lucide-react'
import type { AnalyticsData } from '../types/api'

interface ProductivityGraphsProps {
  analytics: AnalyticsData
}

export function ProductivityGraphs({ analytics }: ProductivityGraphsProps) {
  const { focusMetrics, hourlyDistribution, categoryBreakdown, recentWeeklyVelocity } = analytics

  const hasRealHourlyData = hourlyDistribution.some((h) => h.isReal)
  const hasRealVelocityData = recentWeeklyVelocity.some((v) => v.isReal)

  const maxVelocity = useMemo(() => {
    return Math.max(...recentWeeklyVelocity.map((v) => v.count), 1)
  }, [recentWeeklyVelocity])

  const maxHourlyIntensity = useMemo(() => {
    return Math.max(...hourlyDistribution.map((h) => h.intensity), 1)
  }, [hourlyDistribution])

  const burnoutBadgeColor =
    focusMetrics.burnoutRisk === 'High'
      ? 'badge-rose'
      : focusMetrics.burnoutRisk === 'Moderate'
      ? 'badge-amber'
      : 'badge-emerald'

  return (
    <div className="space-y-6">
      {/* Top Split: Focus & Burnout Meter + Weekly Velocity Chart */}
      <div className="grid-2col">
        {/* Focus Score & Burnout Risk */}
        <section className="page-card flex flex-col justify-between">
          <div className="page-card__header flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="w-5 h-5 text-indigo-400" />
              <h3>Focus Score & Burnout Pulse</h3>
            </div>
            <span className={`badge ${burnoutBadgeColor}`}>
              Burnout Risk: {focusMetrics.burnoutRisk}
            </span>
          </div>

          <div className="focus-meter-body flex items-center gap-6 my-4">
            {/* SVG Focus Score Circle Gauge */}
            <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  className="stroke-slate-800"
                  strokeWidth="10"
                  fill="transparent"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  className="stroke-indigo-500 transition-all duration-1000 ease-out"
                  strokeWidth="10"
                  strokeDasharray={2 * Math.PI * 40}
                  strokeDashoffset={2 * Math.PI * 40 * (1 - focusMetrics.focusScore / 100)}
                  strokeLinecap="round"
                  fill="transparent"
                />
              </svg>
              <div className="absolute flex flex-col items-center justify-center text-center">
                <span className="text-3xl font-extrabold text-white">{focusMetrics.focusScore}</span>
                <span className="text-[10px] uppercase tracking-wider text-indigo-300 font-semibold">Focus Index</span>
              </div>
            </div>

            <div className="space-y-2 text-sm text-slate-300">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{focusMetrics.completedTasks} of {focusMetrics.totalTasks} tasks finished</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{focusMetrics.overdueCount} overdue item(s) pending</span>
              </div>
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{focusMetrics.highPriorityCount} high-priority item(s) active</span>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-indigo-950/40 border border-indigo-800/40 text-xs text-indigo-200/90">
            {focusMetrics.burnoutRisk === 'High' ? (
              <p>⚠️ High workload pressure detected. Consider using AI Auto-Schedule to stagger tasks and insert breaks.</p>
            ) : focusMetrics.focusScore >= 75 ? (
              <p>⚡ Peak focus state! Workload balance is optimal and momentum is strong.</p>
            ) : (
              <p>💡 Maintain steady pace. Focus on high priority items first to reduce task congestion.</p>
            )}
          </div>
        </section>

        {/* 7-Day Velocity Bar Chart */}
        <section className="page-card flex flex-col justify-between">
          <div className="page-card__header flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-400" />
              <h3>7-Day Productivity Velocity</h3>
            </div>
            <span className="badge badge-emerald">
              {hasRealVelocityData ? 'Real Data' : 'Live Velocity'}
            </span>
          </div>

          <div className="velocity-chart flex items-end justify-between gap-3 h-40 pt-4 px-2">
            {recentWeeklyVelocity.map((item, idx) => {
              const heightPercent = Math.max(10, Math.round((item.count / maxVelocity) * 100))
              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 group">
                  <span className="text-[11px] text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                    {item.count}
                  </span>
                  <div className="w-full bg-slate-800/60 rounded-t-md overflow-hidden h-28 flex items-end">
                    <div
                      className="w-full bg-gradient-to-t from-emerald-600 to-cyan-400 rounded-t-md transition-all duration-500 group-hover:brightness-125"
                      style={{ height: `${heightPercent}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-slate-300">{item.day}</span>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      {/* Bottom Split: 24-Hour Peak Focus Heatmap + Category Breakdown */}
      <div className="grid-2col">
        {/* 24-Hour Hourly Focus Heatmap Timeline */}
        <section className="page-card">
          <div className="page-card__header flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-cyan-400" />
              <h3>Peak Productivity Hours (00:00 - 23:00)</h3>
            </div>
            <span className="text-xs text-slate-400">
              {hasRealHourlyData ? 'From your activity logs' : 'Indicative baseline'}
            </span>
          </div>

          {!hasRealHourlyData && (
            <div className="mb-3 p-2.5 rounded-lg bg-slate-800/40 border border-slate-700/50 text-xs text-slate-400 flex items-center gap-2">
              <Activity className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <span>No real hourly data yet. This chart will populate from your actual activity timestamps as you work.</span>
            </div>
          )}

          <div className="hourly-grid grid grid-cols-12 gap-1.5 pt-2">
            {hourlyDistribution.map((h, idx) => {
              const opacity = Math.max(0.15, h.intensity / maxHourlyIntensity)
              return (
                <div
                  key={idx}
                  className="hourly-tile p-1.5 rounded bg-cyan-500/20 border border-cyan-500/30 flex flex-col items-center justify-between group hover:scale-105 transition-transform"
                  style={{ backgroundColor: `rgba(6, 182, 212, ${opacity})` }}
                  title={`${h.hour}: Intensity ${h.intensity}%`}
                >
                  <span className="text-[10px] text-slate-300 font-mono">{h.hour.slice(0, 2)}h</span>
                  <div className="w-full h-1.5 rounded-full bg-cyan-200/40 mt-1" style={{ opacity }} />
                </div>
              )
            })}
          </div>
        </section>

        {/* Task Category & Completion Progress Bars */}
        <section className="page-card">
          <div className="page-card__header flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <PieChart className="w-5 h-5 text-violet-400" />
              <h3>Task Category Execution</h3>
            </div>
          </div>

          <div className="space-y-3">
            {categoryBreakdown.length === 0 ? (
              <p className="text-sm text-slate-400">No categories recorded yet.</p>
            ) : (
              categoryBreakdown.map((cat, idx) => {
                const percent = cat.total > 0 ? Math.round((cat.completed / cat.total) * 100) : 0
                return (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-white">{cat.category}</span>
                      <span className="text-slate-400">
                        {cat.completed}/{cat.total} completed ({percent}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-violet-500 to-indigo-400 rounded-full transition-all duration-700"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
