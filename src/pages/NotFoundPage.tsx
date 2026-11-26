import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return <div className="not-found"><span>404</span><h1>This workspace doesn’t exist.</h1><p>The link may be stale, or the resource has moved.</p><Link className="button button--primary button--md" to="/"><ArrowLeft size={16} />Back to projects</Link></div>
}
