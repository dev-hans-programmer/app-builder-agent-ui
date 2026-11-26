import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight, FolderKanban, Plus, Search, Sparkles } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useApi } from '../app/ApiProvider'
import { Button } from '../components/ui/Button'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StateView'
import { ProjectFormModal } from '../features/projects/ProjectFormModal'
import { formatRelative } from '../lib/format'
import { queryKeys } from '../lib/queryKeys'

export function DashboardPage() {
  const { api } = useApi()
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)
  const [search, setSearch] = useState('')
  const projects = useQuery({ queryKey: queryKeys.projects, queryFn: () => api.projects.list() })
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return (projects.data ?? []).filter((project) => !term || `${project.name} ${project.slug} ${project.description ?? ''}`.toLowerCase().includes(term))
  }, [projects.data, search])

  return (
    <div className="page page--dashboard">
      <header className="page-header page-header--hero">
        <div><p className="eyebrow"><Sparkles size={14} /> Builder control plane</p><h1>Turn an idea into<br /><em>working software.</em></h1><p>Shape requirements, watch the agent build, and ship production-ready Python services from one workspace.</p></div>
        <Button icon={Plus} onClick={() => setCreating(true)}>New project</Button>
      </header>

      <section className="section-block">
        <div className="section-heading"><div><h2>Your projects</h2><p>{projects.data?.length ?? 0} active workspace{projects.data?.length === 1 ? '' : 's'}</p></div><label className="search-box"><Search size={16} /><input aria-label="Search projects" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search projects" /></label></div>
        {projects.isLoading ? <LoadingState rows={4} /> : projects.error ? <ErrorState error={projects.error} retry={() => void projects.refetch()} /> : filtered.length === 0 ? (
          <EmptyState title={search ? 'No matching projects' : 'Your first build starts here'} description={search ? 'Try a different project name or description.' : 'Create a workspace, describe the backend you need, and let the agent take it from there.'} action={!search && <Button icon={Plus} onClick={() => setCreating(true)}>Create a project</Button>} />
        ) : <div className="project-grid">{filtered.map((project, index) => (
          <Link className="project-card" to={`/projects/${project.id}`} key={project.id} style={{ '--delay': `${index * 45}ms` } as React.CSSProperties}>
            <div className="project-card__top"><span className="project-icon"><FolderKanban size={20} /></span><ArrowUpRight size={18} /></div>
            <div><p className="project-card__slug">{project.slug}</p><h3>{project.name}</h3><p>{project.description || 'No project description yet.'}</p></div>
            <footer><span>Updated {formatRelative(project.updated_at)}</span><span>{project.id.slice(0, 6)}</span></footer>
          </Link>
        ))}</div>}
      </section>
      <ProjectFormModal open={creating} onClose={() => setCreating(false)} onCreated={(project) => navigate(`/projects/${project.id}`)} />
    </div>
  )
}
