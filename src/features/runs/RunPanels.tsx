import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Check, CircleDot, Clock3, Code2, Download, ExternalLink, FileArchive, GitBranch, Hash, RefreshCw, Route, ShieldCheck, TerminalSquare, Zap } from 'lucide-react'
import { useApi } from '../../app/ApiProvider'
import { useToast } from '../../app/ToastProvider'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateView'
import { errorMessage } from '../../lib/api/client'
import { formatBytes, formatCost, formatDate, formatDuration, shortId, titleCase } from '../../lib/format'
import { queryKeys } from '../../lib/queryKeys'
import type { Run, RunEvent } from '../../types/api'

export type RunTab = 'overview' | 'steps' | 'tasks' | 'events' | 'logs' | 'artifacts'

export function RunOverview({ run }: { run: Run }) {
  return <div className="panel-grid">
    <section className="panel panel--wide"><div className="panel__header"><div><p className="eyebrow">Build request</p><h2>What the agent is building</h2></div></div><p className="request-copy">{run.request}</p></section>
    <section className="panel"><div className="panel__header"><div><p className="eyebrow">Model usage</p><h2>Tokens & cost</h2></div><Zap size={18} /></div><dl className="detail-list"><div><dt>Input tokens</dt><dd>{run.input_tokens.toLocaleString()}</dd></div><div><dt>Output tokens</dt><dd>{run.output_tokens.toLocaleString()}</dd></div><div><dt>Cached tokens</dt><dd>{run.cached_tokens.toLocaleString()}</dd></div><div className="detail-list__total"><dt>Estimated cost</dt><dd>{formatCost(run.estimated_cost)}</dd></div></dl></section>
    <section className="panel"><div className="panel__header"><div><p className="eyebrow">Source delivery</p><h2>GitHub publication</h2></div><StatusBadge status={run.delivery_status} /></div>{run.repository_url ? <div className="delivery-card"><span className="delivery-card__icon"><GitBranch size={20} /></span><div><strong>{run.repository_owner}/{run.repository_name}</strong><p>{run.repository_branch} · {shortId(run.repository_commit_sha, 7)}</p></div><a className="icon-button" href={run.repository_commit_url || run.repository_url} target="_blank" rel="noreferrer" aria-label="Open repository"><ExternalLink size={17} /></a></div> : <p className="muted-copy">{run.delivery_error || 'Repository details will appear here after a successful configured delivery.'}</p>}</section>
    {(run.error_message || run.delivery_error) && <section className="panel panel--wide panel--danger"><div className="panel__header"><div><p className="eyebrow">Attention needed</p><h2>{run.error_type || 'Delivery error'}</h2></div><AlertTriangle size={19} /></div><p>{run.error_message || run.delivery_error}</p></section>}
    <section className="panel panel--wide"><div className="panel__header"><div><p className="eyebrow">Runtime details</p><h2>Execution metadata</h2></div><Code2 size={18} /></div><dl className="metadata-grid"><div><dt>Execution mode</dt><dd>{titleCase(run.execution_mode)}</dd></div><div><dt>Clarification gate</dt><dd>{run.clarification_gate_enabled ? 'Enabled' : 'Disabled'}</dd></div><div><dt>Queued</dt><dd>{formatDate(run.queued_at)}</dd></div><div><dt>Started</dt><dd>{formatDate(run.started_at)}</dd></div><div><dt>Finished</dt><dd>{formatDate(run.finished_at)}</dd></div><div><dt>Worker</dt><dd className="mono">{run.worker_id || '—'}</dd></div><div><dt>Run ID</dt><dd className="mono">{run.id}</dd></div><div><dt>Retry of</dt><dd className="mono">{run.retry_of_id || '—'}</dd></div></dl></section>
  </div>
}

export function StepsPanel({ runId }: { runId: string }) {
  const { api } = useApi()
  const steps = useQuery({ queryKey: queryKeys.steps(runId), queryFn: () => api.runs.steps(runId) })
  if (steps.isLoading) return <LoadingState rows={6} />
  if (steps.error) return <ErrorState error={steps.error} retry={() => void steps.refetch()} />
  if (!steps.data?.length) return <EmptyState title="No steps recorded" description="Workflow attempts will appear as soon as execution begins." />
  return <div className="timeline">{steps.data.map((step) => <article className="timeline-item" key={step.id}><div className="timeline-item__rail"><span><CircleDot size={14} /></span></div><div className="timeline-item__card"><header><div><p className="eyebrow">Attempt {step.attempt}{step.parent_step_id ? ` · child of ${step.parent_step_id}` : ''}</p><h3>{titleCase(step.step_id)}</h3></div><StatusBadge status={step.status} /></header><div className="step-facts"><span><Clock3 size={13} /> {formatDuration(step.duration_ms)}</span><span><Zap size={13} /> {(step.input_tokens + step.output_tokens).toLocaleString()} tokens</span><span>{formatCost(step.estimated_cost)}</span>{step.model && <span>{step.model}</span>}</div>{step.command && <pre className="command"><TerminalSquare size={14} />{step.command}</pre>}{(step.error_message || step.retry_reason) && <div className="inline-error"><AlertTriangle size={15} /><span>{step.error_message || step.retry_reason}</span></div>}</div></article>)}</div>
}

export function TasksPanel({ runId }: { runId: string }) {
  const { api } = useApi()
  const [selected, setSelected] = useState<string | null>(null)
  const tasks = useQuery({ queryKey: queryKeys.tasks(runId), queryFn: () => api.runs.tasks(runId) })
  if (tasks.isLoading) return <LoadingState rows={5} />
  if (tasks.error) return <ErrorState error={tasks.error} retry={() => void tasks.refetch()} />
  if (!tasks.data?.length) return <EmptyState title="No dynamic task graph" description="Tasks are created for runs using dynamic serial or parallel execution." />
  return <><div className="task-grid">{[...tasks.data].sort((a, b) => a.sequence - b.sequence).map((task) => <button className="task-card" key={task.id} onClick={() => setSelected(task.id)}><header><span className="task-card__sequence">{String(task.sequence).padStart(2, '0')}</span><StatusBadge status={task.status} /></header><div><p className="eyebrow">{task.kind}</p><h3>{task.title}</h3><p>{task.objective}</p></div><footer><span><Route size={13} /> {task.depends_on_task_ids.length} dependencies</span><span>{task.attempt_count}/{task.max_attempts} attempts</span></footer></button>)}</div><TaskModal runId={runId} taskId={selected} onClose={() => setSelected(null)} /></>
}

function TaskModal({ runId, taskId, onClose }: { runId: string; taskId: string | null; onClose: () => void }) {
  const { api } = useApi()
  const notify = useToast()
  const queryClient = useQueryClient()
  const task = useQuery({ queryKey: queryKeys.task(runId, taskId ?? ''), queryFn: () => api.runs.task(runId, taskId!), enabled: Boolean(taskId) })
  const attempts = useQuery({ queryKey: queryKeys.attempts(runId, taskId ?? ''), queryFn: () => api.runs.taskAttempts(runId, taskId!), enabled: Boolean(taskId) })
  const retry = useMutation({ mutationFn: () => api.runs.retryTask(runId, taskId!), onSuccess: (result) => { notify(result.message); void queryClient.invalidateQueries({ queryKey: queryKeys.tasks(runId) }); void queryClient.invalidateQueries({ queryKey: queryKeys.attempts(runId, taskId ?? '') }) } })
  const data = task.data
  return <Modal open={Boolean(taskId)} onClose={onClose} title={data?.title ?? 'Task details'} description={data?.objective} size="lg">{task.isLoading ? <LoadingState rows={4} /> : task.error || !data ? <ErrorState error={task.error ?? new Error('Task not found')} /> : <div className="task-detail"><div className="task-detail__top"><StatusBadge status={data.status} /><span>Priority {data.priority}</span><span>Weight {data.weight}</span><span>{data.attempt_count}/{data.max_attempts} attempts</span>{data.status === 'failed' && <Button size="sm" variant="secondary" icon={RefreshCw} loading={retry.isPending} onClick={() => retry.mutate()}>Retry task</Button>}</div>{retry.error && <p className="form-error">{errorMessage(retry.error)}</p>}<DetailTags title="Allowed paths" values={data.allowed_paths} /><DetailTags title="Verification" values={data.verification} /><div className="form-grid"><DetailTags title="Acceptance criteria" values={data.acceptance_criteria_ids} /><DetailTags title="Contracts" values={data.contract_ids} /></div>{data.error_message && <div className="inline-error"><AlertTriangle size={15} />{data.error_message}</div>}<div><h3 className="subheading">Attempt history</h3>{attempts.isLoading ? <LoadingState rows={2} /> : !attempts.data?.length ? <p className="muted-copy">No attempts have started.</p> : <div className="attempt-list">{attempts.data.map((attempt) => <article key={attempt.id}><div><strong>Attempt {attempt.attempt}</strong><StatusBadge status={attempt.status} /></div><span>{formatDuration(attempt.duration_ms)}</span><span>{(attempt.input_tokens + attempt.output_tokens).toLocaleString()} tokens</span><span>{formatCost(attempt.estimated_cost)}</span>{attempt.error_message && <p>{attempt.error_message}</p>}</article>)}</div>}</div></div>}</Modal>
}

function DetailTags({ title, values }: { title: string; values: string[] }) {
  return <div className="tag-group"><h3>{title}</h3>{values.length ? <div>{values.map((value) => <span key={value}>{value}</span>)}</div> : <p>None specified</p>}</div>
}

export function EventsPanel({ runId, logs = false }: { runId: string; logs?: boolean }) {
  const { api } = useApi()
  const key = logs ? queryKeys.logs(runId) : queryKeys.events(runId)
  const events = useQuery({ queryKey: key, queryFn: () => logs ? api.runs.logs(runId) : api.runs.events(runId) })
  if (events.isLoading) return <LoadingState rows={7} />
  if (events.error) return <ErrorState error={events.error} retry={() => void events.refetch()} />
  if (!events.data?.length) return <EmptyState title={logs ? 'No readable logs yet' : 'No events yet'} description="Durable run activity will appear here as it is recorded." />
  return <div className="event-console">{events.data.map((event) => <EventRow event={event} key={event.id} />)}</div>
}

function EventRow({ event }: { event: RunEvent }) {
  const [expanded, setExpanded] = useState(false)
  const hasPayload = Object.keys(event.payload).length > 0
  return <button className="event-row" onClick={() => hasPayload && setExpanded((value) => !value)} aria-expanded={expanded}><span className="event-row__id">#{event.id}</span><span className={`event-row__level event-row__level--${event.level}`}>{event.level}</span><span className="event-row__body"><strong>{titleCase(event.event_type)}</strong><small>{event.message || event.step_id || 'System event'}</small>{expanded && <pre>{JSON.stringify(event.payload, null, 2)}</pre>}</span><time>{formatDate(event.occurred_at)}</time></button>
}

export function ArtifactsPanel({ runId, repositoryUrl }: { runId: string; repositoryUrl: string | null }) {
  const { api } = useApi()
  const notify = useToast()
  const [downloading, setDownloading] = useState<string | null>(null)
  const artifacts = useQuery({ queryKey: queryKeys.artifacts(runId), queryFn: () => api.runs.artifacts(runId) })
  const download = async (id: string, filename: string) => { setDownloading(id); try { await api.runs.downloadArtifact(id, filename); notify(`Downloaded ${filename}`) } catch (error) { notify(errorMessage(error), 'error') } finally { setDownloading(null) } }
  if (artifacts.isLoading) return <LoadingState rows={4} />
  if (artifacts.error) return <ErrorState error={artifacts.error} retry={() => void artifacts.refetch()} />
  if (!artifacts.data?.length) return <EmptyState title="No artifacts available" description="Generated bundles and reports will be listed here when the workflow produces them." />
  return <div className="artifact-list">{artifacts.data.map((artifact) => <article key={artifact.id}><span className="artifact-icon"><FileArchive size={20} /></span><div><strong>{artifact.filename}</strong><p>{titleCase(artifact.kind)} · {formatBytes(artifact.size_bytes)} · <span className="mono">sha256:{artifact.sha256.slice(0, 10)}</span></p></div>{artifact.local_available ? <Button size="sm" variant="secondary" icon={Download} loading={downloading === artifact.id} onClick={() => void download(artifact.id, artifact.filename)}>Download</Button> : repositoryUrl ? <a className="button button--secondary button--sm" href={repositoryUrl} target="_blank" rel="noreferrer"><ExternalLink size={15} />Repository</a> : <span className="retention-note">Local copy removed</span>}</article>)}</div>
}

export const runTabItems: Array<{ id: RunTab; label: string; icon: typeof Hash }> = [
  { id: 'overview', label: 'Overview', icon: ShieldCheck },
  { id: 'steps', label: 'Steps', icon: Check },
  { id: 'tasks', label: 'Tasks', icon: Route },
  { id: 'events', label: 'Events', icon: Zap },
  { id: 'logs', label: 'Logs', icon: TerminalSquare },
  { id: 'artifacts', label: 'Artifacts', icon: FileArchive },
]
