import { type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useApi } from '../../app/ApiProvider'
import { useToast } from '../../app/ToastProvider'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { errorMessage } from '../../lib/api/client'
import { queryKeys } from '../../lib/queryKeys'
import type { Project } from '../../types/api'

interface ProjectFormModalProps {
  open: boolean
  project?: Project
  onClose: () => void
  onCreated?: (project: Project) => void
}

export function ProjectFormModal({ open, project, onClose, onCreated }: ProjectFormModalProps) {
  const { api } = useApi()
  const notify = useToast()
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: (values: { name: string; slug: string; description: string }) => project
      ? api.projects.update(project.id, { name: values.name, description: values.description || null })
      : api.projects.create({ name: values.name, slug: values.slug || undefined, description: values.description || undefined }),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects })
      notify(project ? 'Project updated' : 'Project created')
      onClose()
      onCreated?.(result)
    },
  })

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const values = {
      name: String(fields.get('name') ?? '').trim(),
      slug: String(fields.get('slug') ?? '').trim(),
      description: String(fields.get('description') ?? '').trim(),
    }
    if (values.name) mutation.mutate(values)
  }

  return (
    <Modal open={open} onClose={onClose} title={project ? 'Edit project' : 'Start a new project'} description={project ? 'Keep this workspace easy for your team to recognize.' : 'A project groups every build request and its complete run history.'}>
      <form className="stack-form" onSubmit={submit}>
        <label className="field"><span>Project name</span><input name="name" autoFocus required maxLength={160} defaultValue={project?.name} placeholder="Customer platform" /></label>
        {!project && <label className="field"><span>Slug <em>optional</em></span><input name="slug" maxLength={80} onChange={(event) => { event.currentTarget.value = event.currentTarget.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') }} placeholder="customer-platform" /><small>We’ll generate one from the name if omitted.</small></label>}
        <label className="field"><span>Description <em>optional</em></span><textarea name="description" rows={3} defaultValue={project?.description ?? ''} placeholder="What will this project deliver?" /></label>
        {mutation.error && <p className="form-error">{errorMessage(mutation.error)}</p>}
        <div className="modal-actions"><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" loading={mutation.isPending}>{project ? 'Save changes' : 'Create project'}</Button></div>
      </form>
    </Modal>
  )
}
