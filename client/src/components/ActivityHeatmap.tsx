import { useState, useMemo } from 'react'
import { Flame, Zap, Calendar, Rocket, Filter, Info } from 'lucide-react'
import type { HeatmapDay, StreaksData } from '../types/api'

interface ActivityHeatmapProps {
  heatmap: HeatmapDay[]
  streaks: StreaksData
  isBootstrapped?: boolean
  realLogCount?: number
}

export function ActivityHeatmap({ heatmap, streaks, isBootstrapped = false, realLogCount = 0 }: ActivityHeatmapProps) {
  const [activeFilter, setActiveFilter] = useState<'all' | 'tasks' | 'meetings' | 'ai'>('all')
  const [hoveredDay, setHoveredDay] = useState<HeatmapDay | null>(null)
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null)

  // Organize 365 days into 52 weeks (7 days per column)
  const weeks = useMemo(() => {
    const result: HeatmapDay[][] = []
    let currentWeek: HeatmapDay[] = []

    heatmap.forEach((day, idx) => {
      currentWeek.push(day)
      if (currentWeek.length === 7 || idx === heatmap.length - 1) {
        result.push(currentWeek)
        currentWeek = []
      }
    })

    return result
  }, [heatmap])

  // Extract month labels based on the first day of each 4th week
  const monthLabels = useMemo(() => {
    const labels: Array<{ name: string; weekIndex: number }> = []
    let lastMonth = ''

    weeks.forEach((week, weekIdx) => {
      if (week.length > 0) {
        const date = new Date(week[0].date)
        const monthName = date.toLocaleString('en-US', { month: 'short' })
        if (monthName !== lastMonth) {
          labels.push({ name: monthName, weekIndex: weekIdx })
          lastMonth = monthName
        }
      }
    })

    return labels
  }, [weeks])

  function getTileClass(day: HeatmapDay) {
    let count = day.count
    if (activeFilter === 'tasks') count = day.details.tasks
    else if (activeFilter === 'meetings') count = day.details.meetings
    else if (activeFilter === 'ai') count = day.details.ai

    if (count === 0) return 'heatmap-tile heatmap-tile--0'
    if (count <= 2) return 'heatmap-tile heatmap-tile--1'
    if (count <= 5) return 'heatmap-tile heatmap-tile--2'
    if (count <= 8) return 'heatmap-tile heatmap-tile--3'
    return 'heatmap-tile heatmap-tile--4'
  }

  function handleMouseEnter(e: React.MouseEvent<HTMLDivElement>, day: HeatmapDay) {
    const rect = e.currentTarget.getBoundingClientRect()
    setTooltipPos({
      x: rect.left + window.scrollX + rect.width / 2,
      y: rect.top + window.scrollY - 10,
    })
    setHoveredDay(day)
  }

  function handleMouseLeave() {
    setHoveredDay(null)
    setTooltipPos(null)
  }

  return (
    <div className="page-card heatmap-card">
      <div className="page-card__header flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-amber-400" />
            <h3 className="text-xl font-bold text-white">Activity & Contribution Heatmap</h3>
          </div>
          <p className="text-sm text-slate-400 mt-1">LeetCode-style daily telemetry tracking across tasks, meetings, and AI core.</p>
        </div>

        {/* Activity Filter Switcher */}
        <div className="heatmap-filters">
          <button
            type="button"
            className={`heatmap-filter-btn ${activeFilter === 'all' ? 'active' : ''}`}
            onClick={() => setActiveFilter('all')}
          >
            <Filter className="w-3.5 h-3.5 mr-1" />
            <span>All</span>
          </button>
          <button
            type="button"
            className={`heatmap-filter-btn ${activeFilter === 'tasks' ? 'active' : ''}`}
            onClick={() => setActiveFilter('tasks')}
          >
            <span>Tasks</span>
          </button>
          <button
            type="button"
            className={`heatmap-filter-btn ${activeFilter === 'meetings' ? 'active' : ''}`}
            onClick={() => setActiveFilter('meetings')}
          >
            <span>Meetings</span>
          </button>
          <button
            type="button"
            className={`heatmap-filter-btn ${activeFilter === 'ai' ? 'active' : ''}`}
            onClick={() => setActiveFilter('ai')}
          >
            <span>AI Core</span>
          </button>
        </div>
      </div>

      {/* Bootstrap / new account notice */}
      {isBootstrapped && (
        <div className="mb-4 flex items-start gap-2.5 p-3 rounded-xl bg-indigo-950/40 border border-indigo-800/40 text-xs text-indigo-200/90">
          <Info className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
          <span>Your heatmap includes seed activity to fill the grid visually. As you create tasks, attend meetings, and use AI tools, your real contributions will replace the background data.</span>
        </div>
      )}

      {/* Streak Counters Banner */}
      <div className="streak-grid mb-6">
        <div className="streak-card streak-card--flame">
          <div className="streak-card__icon">
            <Flame className="w-5 h-5 text-amber-400 animate-bounce" />
          </div>
          <div>
            <strong className="streak-card__val">{streaks.currentStreak} {streaks.currentStreak === 1 ? 'Day' : 'Days'}</strong>
            <span className="streak-card__lbl">Current Streak</span>
          </div>
        </div>

        <div className="streak-card streak-card--zap">
          <div className="streak-card__icon">
            <Zap className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <strong className="streak-card__val">{streaks.longestStreak} {streaks.longestStreak === 1 ? 'Day' : 'Days'}</strong>
            <span className="streak-card__lbl">Longest Streak</span>
          </div>
        </div>

        <div className="streak-card streak-card--cal">
          <div className="streak-card__icon">
            <Calendar className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <strong className="streak-card__val">{streaks.totalActiveDays} {streaks.totalActiveDays === 1 ? 'Day' : 'Days'}</strong>
            <span className="streak-card__lbl">Total Active Days</span>
          </div>
        </div>

        <div className="streak-card streak-card--rocket">
          <div className="streak-card__icon">
            <Rocket className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <strong className="streak-card__val">{streaks.totalContributions}</strong>
            <span className="streak-card__lbl">{streaks.totalContributions === 1 ? 'Total Contribution' : 'Total Contributions'}</span>
          </div>
        </div>
      </div>

      {/* Heatmap Grid Visualizer */}
      <div className="heatmap-scroll-wrapper">
        <div className="heatmap-container">
          {/* Months Header */}
          <div className="heatmap-months-header">
            {monthLabels.map((m, idx) => (
              <span
                key={idx}
                className="heatmap-month-label"
                style={{ gridColumnStart: m.weekIndex + 1 }}
              >
                {m.name}
              </span>
            ))}
          </div>

          {/* Weekday Sidebar + Grid */}
          <div className="heatmap-body flex gap-2">
            <div className="heatmap-day-labels flex flex-col justify-between text-xs text-slate-500 py-1">
              <span>Mon</span>
              <span>Wed</span>
              <span>Fri</span>
            </div>

            <div className="heatmap-grid" style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}>
              {weeks.map((week, weekIdx) => (
                <div key={weekIdx} className="heatmap-week-column flex flex-col gap-1">
                  {week.map((day) => (
                    <div
                      key={day.date}
                      className={getTileClass(day)}
                      onMouseEnter={(e) => handleMouseEnter(e, day)}
                      onMouseLeave={handleMouseLeave}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Heatmap Legend */}
      <div className="heatmap-footer flex items-center justify-between mt-4 pt-3 border-t border-slate-800 text-xs text-slate-400">
        <span>
          {realLogCount > 0
            ? `${realLogCount} real activity log(s) tracked over the past 365 days`
            : 'Showing seed activity — start working to build real telemetry'}
        </span>
        <div className="heatmap-legend flex items-center gap-1.5">
          <span>Less</span>
          <span className="heatmap-tile heatmap-tile--0 w-3 h-3 rounded-sm inline-block" />
          <span className="heatmap-tile heatmap-tile--1 w-3 h-3 rounded-sm inline-block" />
          <span className="heatmap-tile heatmap-tile--2 w-3 h-3 rounded-sm inline-block" />
          <span className="heatmap-tile heatmap-tile--3 w-3 h-3 rounded-sm inline-block" />
          <span className="heatmap-tile heatmap-tile--4 w-3 h-3 rounded-sm inline-block" />
          <span>More</span>
        </div>
      </div>

      {/* Floating Hover Tooltip */}
      {hoveredDay && tooltipPos && (
        <div
          className="heatmap-tooltip"
          style={{
            left: `${tooltipPos.x}px`,
            top: `${tooltipPos.y}px`,
          }}
        >
          <strong>{hoveredDay.count} contribution(s)</strong>
          <small className="block text-slate-300">
            {new Date(hoveredDay.date).toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </small>
          <div className="mt-1 pt-1 border-t border-slate-700/60 text-[11px] text-emerald-300 space-y-0.5">
            <div>• Tasks: {hoveredDay.details.tasks}</div>
            <div>• Meetings: {hoveredDay.details.meetings}</div>
            <div>• AI Queries: {hoveredDay.details.ai}</div>
          </div>
        </div>
      )}
    </div>
  )
}
