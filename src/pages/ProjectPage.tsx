import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Bot, CalendarDays, Edit3, MoreHorizontal, Play, Plus, Timer, Workflow } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useApi } from '../app/ApiProvider'
import { useToast } from '../app/ToastProvider'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { StatusBadge } from '../components/ui/StatusBadge'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StateView'
import { ProjectFormModal } from '../features/projects/ProjectFormModal'
import { CreateRunModal } from '../features/runs/CreateRunModal'
import { formatCost, formatDate, formatRelative, shortId, terminalStatuses, titleCase } from '../lib/format'
import { queryKeys } from '../lib/queryKeys'
import type { Run } from '../types/api'

export function ProjectPage() {
  const { projectId = '' } = useParams()
  const { api } = useApi()
  const navigate = useNavigate()
  const notify = useToast()
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState(false)
  const [creatingRun, setCreatingRun] = useState(false)
  const [archiving, setArchiving] = useState(false)
  const project = useQuery({ queryKey: queryKeys.project(projectId), queryFn: () => api.projects.get(projectId), enabled: Boolean(projectId) })
  const runs = useQuery({
    queryKey: queryKeys.projectRuns(projectId),
    queryFn: () => api.projects.runs(projectId),
    enabled: Boolean(projectId),
    refetchInterval: (query) => (query.state.data as Run[] | undefined)?.some((run) => !terminalStatuses.has(run.status)) ? 4_000 : false,
  })
  const archive = useMutation({ mutationFn: () => api.projects.archive(projectId), onSuccess: () => { notify('Project archived'); void queryClient.invalidateQueries({ queryKey: queryKeys.projects }); navigate('/') } })
  const totals = useMemo(() => ({
    completed: runs.data?.filter((run) => run.status === 'completed').length ?? 0,
    active: runs.data?.filter((run) => !terminalStatuses.has(run.status)).length ?? 0,
    cost: runs.data?.reduce((sum, run) => sum + run.estimated_cost, 0) ?? 0,
  }), [runs.data])

  if (project.isLoading) return <div className="page"><LoadingState rows={5} /></div>
  if (project.error || !project.data) return <div className="page"><ErrorState error={project.error ?? new Error('Project not found')} retry={() => void project.refetch()} /></div>
  const data = project.data

  return <div className="page">
    <Link className="back-link" to="/"><ArrowLeft size={15} /> All projects</Link>
    <header className="page-header project-header">
      <div><p className="eyebrow">{data.slug}</p><h1>{data.name}</h1><p>{data.description || 'No description has been added to this project.'}</p></div>
      <div className="header-actions"><Button variant="secondary" icon={Edit3} onClick={() => setEditing(true)}>Edit</Button><Button icon={Plus} onClick={() => setCreatingRun(true)}>New build</Button><button className="icon-button" aria-label="Archive project" title="Archive project" onClick={() => setArchiving(true)}><MoreHorizontal size={19} /></button></div>
    </header>
    <div className="metric-grid metric-grid--four">
      <article className="metric"><span><Workflow size={16} /> Total builds</span><strong>{runs.data?.length ?? 0}</strong><small>Since {formatDate(data.created_at)}</small></article>
      <article className="metric"><span><Play size={16} /> Active</span><strong>{totals.active}</strong><small>Queued or in progress</small></article>
      <article className="metric"><span><Bot size={16} /> Completed</span><strong>{totals.completed}</strong><small>Successful deliveries</small></article>
      <article className="metric"><span><Timer size={16} /> Total spend</span><strong>{formatCost(totals.cost)}</strong><small>Estimated model usage</small></article>
    </div>
    <section className="section-block">
      <div className="section-heading"><div><h2>Build history</h2><p>Every request, checkpoint, and delivery for this project.</p></div></div>
      {runs.isLoading ? <LoadingState rows={4} /> : runs.error ? <ErrorState error={runs.error} retry={() => void runs.refetch()} /> : !runs.data?.length ? <EmptyState title="No builds yet" description="Describe what you want to build and the agent will create the first run." action={<Button icon={Plus} onClick={() => setCreatingRun(true)}>Queue your first build</Button>} /> : <div className="run-list">{runs.data.map((run) => <RunRow key={run.id} run={run} projectId={projectId} />)}</div>}
    </section>
    <ProjectFormModal open={editing} project={data} onClose={() => setEditing(false)} />
    <CreateRunModal projectId={projectId} open={creatingRun} onClose={() => setCreatingRun(false)} />
    <ConfirmDialog open={archiving} title="Archive this project?" description="It will disappear from the active project list. Existing run data remains in the control plane." confirmLabel="Archive project" busy={archive.isPending} onClose={() => setArchiving(false)} onConfirm={() => archive.mutate()} />
  </div>
}

function RunRow({ run, projectId }: { run: Run; projectId: string }) {
  return <Link className="run-row" to={`/projects/${projectId}/runs/${run.id}`}>
    <div className="run-row__status"><StatusBadge status={run.status} pulse /><small>{shortId(run.id)}</small></div>
    <div className="run-row__main"><strong>{run.request}</strong><span><CalendarDays size={13} /> {formatRelative(run.created_at)} · {titleCase(run.execution_mode)}</span></div>
    <div className="run-row__progress"><span>{Math.round(run.progress * 100)}%</span><div className="progress"><i style={{ width: `${Math.max(run.progress * 100, run.status === 'completed' ? 100 : 2)}%` }} /></div></div>
    <div className="run-row__phase"><small>Current phase</small><span>{titleCase(run.phase)}</span></div>
    <div className="run-row__cost"><small>Est. cost</small><span>{formatCost(run.estimated_cost)}</span></div>
    <Play size={16} className="run-row__arrow" />
  </Link>
}
