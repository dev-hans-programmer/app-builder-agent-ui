import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { ApiClient } from '../lib/api/client'
import { api, type Api } from '../lib/api/endpoints'
import { useSettings } from './SettingsProvider'

interface ApiContextValue {
  client: ApiClient
  api: Api
}

const ApiContext = createContext<ApiContextValue | null>(null)

export function ApiProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings()
  const value = useMemo(() => {
    const client = new ApiClient(settings)
    return { client, api: api(client) }
  }, [settings])
  return <ApiContext.Provider value={value}>{children}</ApiContext.Provider>
}

export function useApi() {
  const context = useContext(ApiContext)
  if (!context) throw new Error('useApi must be used within ApiProvider')
  return context
}
