import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="page-card page-card--hero">
      <div>
        <span className="page-card__eyebrow">Not found</span>
        <h3>This page does not exist</h3>
        <p>The requested route was not found. Use the app navigation to return to a valid page.</p>
      </div>
      <Link className="primary-action" to="/app/dashboard">
        Go to dashboard
      </Link>
    </div>
  )
}
