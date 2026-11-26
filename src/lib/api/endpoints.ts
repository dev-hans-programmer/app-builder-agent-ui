import type {
  ActionResponse,
  Artifact,
  Health,
  ID,
  Project,
  ProjectCreate,
  ProjectUpdate,
  Run,
  RunCreate,
  RunEvent,
  RunStep,
  RunTask,
  RunTaskAttempt,
} from '../../types/api'
import type { ApiClient } from './client'

const query = (values: Record<string, string | number | undefined>) => {
  const params = new URLSearchParams()
  Object.entries(values).forEach(([key, value]) => value !== undefined && params.set(key, String(value)))
  const result = params.toString()
  return result ? `?${result}` : ''
}

export const api = (client: ApiClient) => ({
  health: {
    live: () => client.get<Health>('/health/live'),
    ready: () => client.get<Health>('/health/ready', [503]),
  },
  projects: {
    list: (offset = 0, limit = 200) => client.get<Project[]>(`/api/v1/projects${query({ offset, limit })}`),
    get: (projectId: ID) => client.get<Project>(`/api/v1/projects/${projectId}`),
    create: (payload: ProjectCreate) => client.post<Project>('/api/v1/projects', payload),
    update: (projectId: ID, payload: ProjectUpdate) => client.patch<Project>(`/api/v1/projects/${projectId}`, payload),
    archive: (projectId: ID) => client.delete(`/api/v1/projects/${projectId}`),
    runs: (projectId: ID, offset = 0, limit = 200) =>
      client.get<Run[]>(`/api/v1/projects/${projectId}/runs${query({ offset, limit })}`),
    createRun: (projectId: ID, payload: RunCreate) => client.post<Run>(`/api/v1/projects/${projectId}/runs`, payload),
  },
  runs: {
    get: (runId: ID) => client.get<Run>(`/api/v1/runs/${runId}`),
    steps: (runId: ID) => client.get<RunStep[]>(`/api/v1/runs/${runId}/steps`),
    tasks: (runId: ID) => client.get<RunTask[]>(`/api/v1/runs/${runId}/tasks`),
    task: (runId: ID, taskId: ID) => client.get<RunTask>(`/api/v1/runs/${runId}/tasks/${taskId}`),
    taskAttempts: (runId: ID, taskId: ID) =>
      client.get<RunTaskAttempt[]>(`/api/v1/runs/${runId}/tasks/${taskId}/attempts`),
    retryTask: (runId: ID, taskId: ID) =>
      client.post<ActionResponse>(`/api/v1/runs/${runId}/tasks/${taskId}/retry`),
    events: (runId: ID, afterId = 0, limit = 1000) =>
      client.get<RunEvent[]>(`/api/v1/runs/${runId}/events${query({ after_id: afterId, limit })}`),
    logs: (runId: ID, afterId = 0, limit = 1000) =>
      client.get<RunEvent[]>(`/api/v1/runs/${runId}/logs${query({ after_id: afterId, limit })}`),
    artifacts: (runId: ID) => client.get<Artifact[]>(`/api/v1/runs/${runId}/artifacts`),
    cancel: (runId: ID) => client.post<ActionResponse>(`/api/v1/runs/${runId}/cancel`),
    resume: (runId: ID) => client.post<ActionResponse>(`/api/v1/runs/${runId}/resume`),
    retry: (runId: ID) => client.post<Run>(`/api/v1/runs/${runId}/retry`),
    downloadArtifact: (artifactId: ID, filename: string) =>
      client.download(`/api/v1/artifacts/${artifactId}/download`, filename),
  },
})

export type Api = ReturnType<typeof api>
