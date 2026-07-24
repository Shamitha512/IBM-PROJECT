import { useEffect, useState } from 'react'
import { RefreshCw, Flame } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { requestJson } from '../lib/api'
import type { AnalyticsData } from '../types/api'
import { ActivityHeatmap } from '../components/ActivityHeatmap'
import { ProductivityGraphs } from '../components/ProductivityGraphs'

export function AnalyticsPage() {
  const { token } = useAuth()
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  async function loadAnalytics() {
    if (!token) return
    setLoading(true)
    setError(null)
    try {
      const data = await requestJson<AnalyticsData>('/analytics', {}, token)
      setAnalytics(data)
    } catch (err) {
      console.error('Error fetching analytics telemetry:', err)
      setError(err instanceof Error ? err.message : 'Failed to load analytics telemetry')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAnalytics()
  }, [token])

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner" />
        <p>Syncing heatmap matrix and focus telemetry...</p>
      </div>
    )
  }

  if (error || !analytics) {
    return (
      <div className="page-stack">
        <div className="page-card page-card--error">
          <p>{error || 'Unable to display analytics telemetry.'}</p>
          <button type="button" className="secondary-action mt-3" onClick={loadAnalytics}>
            Retry Connection
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="page-stack">
      {/* Top Hero Card */}
      <div className="page-card page-card--hero">
        <div className="page-card__hero-content">
          <div className="hero-badge">
            <Flame className="w-4 h-4 text-amber-400 mr-1.5" />
            <span>LeetCode Style Activity Telemetry</span>
          </div>
          <h3>User Activity & Heatmap Analytics</h3>
          <p>Real-time contribution tracking, streak counters, focus scores, and 24-hour peak focus pulse.</p>
        </div>
        <div className="page-card__hero-actions">
          <button
            type="button"
            className="secondary-action flex items-center gap-1.5"
            onClick={loadAnalytics}
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refresh Analytics</span>
          </button>
        </div>
      </div>

      {/* LeetCode Activity Heatmap Component */}
      <ActivityHeatmap
        heatmap={analytics.heatmap}
        streaks={analytics.streaks}
        isBootstrapped={analytics.isBootstrapped}
        realLogCount={analytics.aiStats?.totalLogsTracked ?? 0}
      />

      {/* Focus & Burnout Graphs Component */}
      <ProductivityGraphs analytics={analytics} />
    </div>
  )
}
