import type { FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { KeyRound, Link2 } from 'lucide-react'
import { useSettings } from '../../app/SettingsProvider'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'

export function SettingsModal() {
  const { settings, saveSettings, settingsOpen, setSettingsOpen } = useSettings()
  const queryClient = useQueryClient()

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const baseUrl = String(values.get('baseUrl') ?? '')
    const apiKey = String(values.get('apiKey') ?? '')
    saveSettings({ baseUrl, apiKey })
    void queryClient.invalidateQueries()
  }

  return (
    <Modal open={settingsOpen} onClose={() => setSettingsOpen(false)} title="API connection" description="Stored only in this browser. Leave the URL blank when using the included proxy.">
      <form className="stack-form" onSubmit={submit}>
        <label className="field">
          <span><Link2 size={15} /> API base URL</span>
          <input name="baseUrl" defaultValue={settings.baseUrl} placeholder="http://127.0.0.1:8080" inputMode="url" />
          <small>For direct browser access, the backend must allow this UI origin via CORS.</small>
        </label>
        <label className="field">
          <span><KeyRound size={15} /> API key</span>
          <input name="apiKey" type="password" defaultValue={settings.apiKey} placeholder="Optional CONTROL_API_KEY" autoComplete="off" />
        </label>
        <div className="modal-actions">
          <Button type="button" variant="ghost" onClick={() => setSettingsOpen(false)}>Cancel</Button>
          <Button type="submit">Save connection</Button>
        </div>
      </form>
    </Modal>
  )
}
