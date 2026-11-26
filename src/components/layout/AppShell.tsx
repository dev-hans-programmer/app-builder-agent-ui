import { Activity, Boxes, Command, KeyRound, Settings2 } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useApi } from '../../app/ApiProvider'
import { useSettings } from '../../app/SettingsProvider'
import { queryKeys } from '../../lib/queryKeys'
import { StatusBadge } from '../ui/StatusBadge'
import { SettingsModal } from '../../features/settings/SettingsModal'

export function AppShell() {
  const { api } = useApi()
  const { settings, setSettingsOpen } = useSettings()
  const health = useQuery({
    queryKey: queryKeys.health,
    queryFn: api.health.ready,
    refetchInterval: 30_000,
  })

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand__mark"><Command size={20} strokeWidth={2.4} /></span>
          <span><strong>Foundry</strong><small>App Builder</small></span>
        </div>
        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/" end><Boxes size={18} /><span>Projects</span></NavLink>
        </nav>
        <div className="sidebar__bottom">
          <div className="connection-card">
            <div><Activity size={15} /><span>Control plane</span></div>
            {health.data ? <StatusBadge status={health.data.status} /> : <span className="muted">Checking…</span>}
          </div>
          <button className="sidebar-action" onClick={() => setSettingsOpen(true)}>
            <Settings2 size={17} />
            <span>Connection</span>
            {settings.apiKey && <KeyRound size={13} className="sidebar-action__meta" />}
          </button>
        </div>
      </aside>
      <main className="main-content"><Outlet /></main>
      <SettingsModal />
    </div>
  )
}
