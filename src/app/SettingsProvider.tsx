import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type { ApiSettings } from '../types/api'

const STORAGE_KEY = 'foundry.api-settings'

const defaults: ApiSettings = {
  baseUrl: import.meta.env.VITE_API_BASE_URL ?? '',
  apiKey: '',
}

const loadSettings = (): ApiSettings => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<ApiSettings>
    return { ...defaults, ...saved }
  } catch {
    return defaults
  }
}

interface SettingsContextValue {
  settings: ApiSettings
  saveSettings: (settings: ApiSettings) => void
  settingsOpen: boolean
  setSettingsOpen: (open: boolean) => void
}

const SettingsContext = createContext<SettingsContextValue | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(loadSettings)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const value = useMemo<SettingsContextValue>(() => ({
    settings,
    settingsOpen,
    setSettingsOpen,
    saveSettings: (next) => {
      const normalized = { baseUrl: next.baseUrl.trim().replace(/\/$/, ''), apiKey: next.apiKey.trim() }
      setSettings(normalized)
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(normalized))
      setSettingsOpen(false)
    },
  }), [settings, settingsOpen])

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettings() {
  const context = useContext(SettingsContext)
  if (!context) throw new Error('useSettings must be used within SettingsProvider')
  return context
}
