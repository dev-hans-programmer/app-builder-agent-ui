import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useApi } from '../../app/ApiProvider'
import { useToast } from '../../app/ToastProvider'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { errorMessage } from '../../lib/api/client'
import { queryKeys } from '../../lib/queryKeys'
import type { ExecutionMode } from '../../types/api'

export function CreateRunModal({ projectId, open, onClose }: { projectId: string; open: boolean; onClose: () => void }) {
  const { api } = useApi()
  const navigate = useNavigate()
  const notify = useToast()
  const queryClient = useQueryClient()
  const [request, setRequest] = useState('')
  const [mode, setMode] = useState<ExecutionMode>('dynamic_serial')
  const [clarification, setClarification] = useState(false)
  const [idempotencyKey, setIdempotencyKey] = useState('')

  const mutation = useMutation({
    mutationFn: () => api.projects.createRun(projectId, {
      request: request.trim(),
      execution_mode: mode,
      clarification_gate_enabled: clarification,
      idempotency_key: idempotencyKey.trim() || undefined,
    }),
    onSuccess: (run) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.projectRuns(projectId) })
      notify('Build queued successfully')
      navigate(`/projects/${projectId}/runs/${run.id}`)
    },
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (request.trim()) mutation.mutate()
  }

  return (
    <Modal open={open} onClose={onClose} title="Describe your next build" description="Be specific about users, behavior, data, constraints, and the outcome you expect." size="lg">
      <form className="stack-form" onSubmit={submit}>
        <label className="field"><span>Build request</span><textarea autoFocus required rows={8} value={request} onChange={(event) => setRequest(event.target.value)} placeholder="Build a production-ready inventory API with role-based access, audit history, PostgreSQL migrations, and comprehensive tests…" /><small>{request.length.toLocaleString()} characters</small></label>
        <div className="form-grid">
          <label className="field"><span>Execution mode</span><select value={mode} onChange={(event) => setMode(event.target.value as ExecutionMode)}><option value="dynamic_serial">Dynamic · serial</option><option value="dynamic_parallel">Dynamic · parallel</option><option value="legacy">Legacy workflow</option></select></label>
          <label className="field"><span>Idempotency key <em>optional</em></span><input maxLength={160} value={idempotencyKey} onChange={(event) => setIdempotencyKey(event.target.value)} placeholder="inventory-api-v1" /></label>
        </div>
        <label className="toggle-field"><input type="checkbox" checked={clarification} onChange={(event) => setClarification(event.target.checked)} /><span><strong>Enable clarification gate</strong><small>Pause when requirements need human clarification.</small></span></label>
        {mutation.error && <p className="form-error">{errorMessage(mutation.error)}</p>}
        <div className="modal-actions"><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" loading={mutation.isPending}>Queue build</Button></div>
      </form>
    </Modal>
  )
}
