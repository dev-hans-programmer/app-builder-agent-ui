import { CircleAlert, Inbox } from 'lucide-react'
import type { ReactNode } from 'react'
import { errorMessage } from '../../lib/api/client'
import { Button } from './Button'

export function LoadingState({ rows = 3 }: { rows?: number }) {
  return <div className="skeleton-list" aria-label="Loading">{Array.from({ length: rows }, (_, index) => <div className="skeleton" key={index} />)}</div>
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="state-view"><Inbox size={25} /><h3>{title}</h3><p>{description}</p>{action}</div>
}

export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  return <div className="state-view state-view--error"><CircleAlert size={25} /><h3>Unable to load</h3><p>{errorMessage(error)}</p>{retry && <Button variant="secondary" onClick={retry}>Try again</Button>}</div>
}
