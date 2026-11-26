import { clsx } from 'clsx'
import { titleCase } from '../../lib/format'

const success = new Set(['ok', 'completed', 'succeeded', 'ready'])
const danger = new Set(['failed', 'cancelled', 'blocked', 'degraded'])
const active = new Set(['running', 'publishing', 'cancelling'])
const warning = new Set(['queued', 'paused', 'waiting_dependencies'])

export function StatusBadge({ status, pulse = false }: { status: string; pulse?: boolean }) {
  const tone = success.has(status) ? 'success' : danger.has(status) ? 'danger' : active.has(status) ? 'active' : warning.has(status) ? 'warning' : 'neutral'
  return <span className={clsx('status-badge', `status-badge--${tone}`, pulse && active.has(status) && 'status-badge--pulse')}><i />{titleCase(status)}</span>
}
