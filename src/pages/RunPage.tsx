import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CircleStop, Copy, ExternalLink, MoreHorizontal, Radio, RefreshCw, RotateCcw } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useApi } from '../app/ApiProvider'
import { useToast } from '../app/ToastProvider'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { StatusBadge } from '../components/ui/StatusBadge'
import { ErrorState, LoadingState } from '../components/ui/StateView'
import { ArtifactsPanel, EventsPanel, RunOverview, StepsPanel, TasksPanel, runTabItems, type RunTab } from '../features/runs/RunPanels'
import { useRunStream } from '../features/runs/useRunStream'
import { errorMessage } from '../lib/api/client'
import { formatCost, shortId, terminalStatuses, titleCase } from '../lib/format'
import { queryKeys } from '../lib/queryKeys'

export function RunPage() {
  const { projectId = '', runId = '' } = useParams()
  const { api } = useApi()
  const notify = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const tab = (runTabItems.some((item) => item.id === searchParams.get('tab')) ? searchParams.get('tab') : 'overview') as RunTab
  const run = useQuery({ queryKey: queryKeys.run(runId), queryFn: () => api.runs.get(runId), enabled: Boolean(runId), refetchInterval: (query) => terminalStatuses.has(query.state.data?.status ?? '') ? false : 5_000 })
  const connected = useRunStream(runId, Boolean(run.data && !terminalStatuses.has(run.data.status)))
  const invalidate = () => { void queryClient.invalidateQueries({ queryKey: queryKeys.run(runId) }); void queryClient.invalidateQueries({ queryKey: queryKeys.projectRuns(projectId) }) }
  const cancel = useMutation({ mutationFn: () => api.runs.cancel(runId), onSuccess: (result) => { notify(result.message); setConfirmCancel(false); invalidate() } })
  const resume = useMutation({ mutationFn: () => api.runs.resume(runId), onSuccess: (result) => { notify(result.message); invalidate() }, onError: (error) => notify(errorMessage(error), 'error') })
  const retry = useMutation({ mutationFn: () => api.runs.retry(runId), onSuccess: (next) => { notify('Retry queued as a new run'); void queryClient.invalidateQueries({ queryKey: queryKeys.projectRuns(projectId) }); navigate(`/projects/${projectId}/runs/${next.id}`) }, onError: (error) => notify(errorMessage(error), 'error') })
  const resync = async () => {
    setSyncing(true)
    try {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['runs', runId] }),
        queryClient.invalidateQueries({ queryKey: queryKeys.projectRuns(projectId) }),
      ])
      notify('Run data refreshed')
    } finally {
      setSyncing(false)
    }
  }

  if (run.isLoading) return <div className="page"><LoadingState rows={6} /></div>
  if (run.error || !run.data) return <div className="page"><ErrorState error={run.error ?? new Error('Run not found')} retry={() => void run.refetch()} /></div>
  const data = run.data
  const canCancel = ['queued', 'running'].includes(data.status)
  const canResume = data.status === 'paused'
  const canRetry = ['failed', 'cancelled'].includes(data.status)

  return <div className="page page--run">
    <Link className="back-link" to={`/projects/${projectId}`}><ArrowLeft size={15} /> Project builds</Link>
    <header className="page-header run-header"><div><div className="run-title-line"><StatusBadge status={data.status} pulse /><span className="mono">RUN-{shortId(data.id).toUpperCase()}</span>{!terminalStatuses.has(data.status) && <span className={`live-indicator ${connected ? 'live-indicator--on' : ''}`}><Radio size={13} />{connected ? 'Live' : 'Reconnecting'}</span>}</div><h1>{titleCase(data.phase)}</h1><p>{data.request}</p></div><div className="header-actions"><Button variant="secondary" icon={RefreshCw} loading={syncing} onClick={() => void resync()}>Refresh</Button>{data.repository_url && <a className="button button--secondary button--md" href={data.repository_url} target="_blank" rel="noreferrer"><ExternalLink size={16} />Repository</a>}{canResume && <Button icon={RotateCcw} loading={resume.isPending} onClick={() => resume.mutate()}>Resume</Button>}{canRetry && <Button icon={RefreshCw} loading={retry.isPending} onClick={() => retry.mutate()}>Retry run</Button>}{canCancel && <Button variant="danger" icon={CircleStop} onClick={() => setConfirmCancel(true)}>Cancel</Button>}<button className="icon-button" aria-label="Copy run ID" title="Copy run ID" onClick={() => { void navigator.clipboard.writeText(data.id); notify('Run ID copied') }}><Copy size={17} /></button><button className="icon-button" aria-label="More run actions"><MoreHorizontal size={18} /></button></div></header>
    <div className="run-progress-card"><div className="run-progress-card__top"><div><strong>{Math.round(data.progress * 100)}%</strong><span>overall progress</span></div><div><span>Current step</span><strong>{data.current_step_id ? titleCase(data.current_step_id) : 'Waiting for worker'}</strong></div><div><span>Execution</span><strong>{titleCase(data.execution_mode)}</strong></div><div><span>Est. cost</span><strong>{formatCost(data.estimated_cost)}</strong></div></div><div className="progress progress--large"><i style={{ width: `${Math.max(data.progress * 100, data.status === 'completed' ? 100 : 1)}%` }} /></div></div>
    <nav className="tab-bar" aria-label="Run details">{runTabItems.map(({ id, label, icon: Icon }) => <button className={tab === id ? 'active' : ''} key={id} onClick={() => setSearchParams(id === 'overview' ? {} : { tab: id })}><Icon size={15} />{label}</button>)}</nav>
    <section className="tab-content">{tab === 'overview' && <RunOverview run={data} />}{tab === 'steps' && <StepsPanel runId={runId} />}{tab === 'tasks' && <TasksPanel runId={runId} />}{tab === 'events' && <EventsPanel runId={runId} />}{tab === 'logs' && <EventsPanel runId={runId} logs />}{tab === 'artifacts' && <ArtifactsPanel runId={runId} repositoryUrl={data.repository_url} />}</section>
    <ConfirmDialog open={confirmCancel} title="Cancel this build?" description="Cancellation is cooperative. The worker will stop at the next safe checkpoint and retain recorded progress." confirmLabel="Cancel build" busy={cancel.isPending} onClose={() => setConfirmCancel(false)} onConfirm={() => cancel.mutate()} />
  </div>
}
