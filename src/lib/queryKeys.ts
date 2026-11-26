export const queryKeys = {
  health: ['health'] as const,
  projects: ['projects'] as const,
  project: (id: string) => ['projects', id] as const,
  projectRuns: (id: string) => ['projects', id, 'runs'] as const,
  run: (id: string) => ['runs', id] as const,
  steps: (id: string) => ['runs', id, 'steps'] as const,
  tasks: (id: string) => ['runs', id, 'tasks'] as const,
  task: (runId: string, taskId: string) => ['runs', runId, 'tasks', taskId] as const,
  attempts: (runId: string, taskId: string) => ['runs', runId, 'tasks', taskId, 'attempts'] as const,
  events: (id: string) => ['runs', id, 'events'] as const,
  logs: (id: string) => ['runs', id, 'logs'] as const,
  artifacts: (id: string) => ['runs', id, 'artifacts'] as const,
}
