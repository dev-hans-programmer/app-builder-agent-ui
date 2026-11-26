export type ID = string
export type ISODate = string

export type RunStatus =
  | 'queued'
  | 'running'
  | 'cancelling'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'cancelled'

export type ExecutionMode = 'legacy' | 'dynamic_serial' | 'dynamic_parallel'

export interface Project {
  id: ID
  slug: string
  name: string
  description: string | null
  archived_at: ISODate | null
  created_at: ISODate
  updated_at: ISODate
}

export interface ProjectCreate {
  name: string
  slug?: string
  description?: string
}

export interface ProjectUpdate {
  name?: string
  description?: string | null
}

export interface Run {
  id: ID
  project_id: ID
  retry_of_id: ID | null
  request: string
  execution_mode: ExecutionMode
  clarification_gate_enabled: boolean
  status: RunStatus
  phase: string
  progress: number
  current_step_id: string | null
  queue_task_id: string | null
  worker_id: string | null
  queued_at: ISODate | null
  started_at: ISODate | null
  finished_at: ISODate | null
  heartbeat_at: ISODate | null
  lease_expires_at: ISODate | null
  cancel_requested_at: ISODate | null
  error_type: string | null
  error_message: string | null
  input_tokens: number
  output_tokens: number
  cached_tokens: number
  estimated_cost: number
  delivery_status: string
  delivery_error: string | null
  repository_owner: string | null
  repository_name: string | null
  repository_url: string | null
  repository_branch: string | null
  repository_commit_sha: string | null
  repository_commit_url: string | null
  published_at: ISODate | null
  created_at: ISODate
  updated_at: ISODate
}

export interface RunCreate {
  request: string
  execution_mode?: ExecutionMode
  clarification_gate_enabled: boolean
  idempotency_key?: string
}

export interface RunStep {
  id: ID
  run_id: ID
  step_id: string
  parent_step_id: string | null
  spec_id: string | null
  task_id: string | null
  attempt: number
  status: string
  model: string | null
  prompt_version: string | null
  prompt_hash: string | null
  input_tokens: number
  output_tokens: number
  cached_tokens: number
  estimated_cost: number
  command: string | null
  exit_code: number | null
  retry_reason: string | null
  error_type: string | null
  error_message: string | null
  stack_trace: string | null
  started_at: ISODate | null
  ended_at: ISODate | null
  duration_ms: number | null
}

export interface RunEvent {
  id: number
  run_id: ID
  step_id: string | null
  event_type: string
  level: string
  status: string | null
  message: string | null
  payload: Record<string, unknown>
  occurred_at: ISODate
}

export interface Artifact {
  id: ID
  run_id: ID
  step_id: string | null
  kind: string
  filename: string
  mime_type: string | null
  sha256: string
  size_bytes: number
  local_available: boolean
  local_deleted_at: ISODate | null
  created_at: ISODate
}

export interface RunTask {
  id: ID
  run_id: ID
  task_key: string
  plan_task_id: string
  kind: string
  title: string
  objective: string
  status: string
  sequence: number
  priority: number
  weight: number
  acceptance_criteria_ids: string[]
  contract_ids: string[]
  policy_rule_ids: string[]
  allowed_paths: string[]
  verification: string[]
  depends_on_task_ids: ID[]
  attempt_count: number
  max_attempts: number
  queue_task_id: string | null
  worker_id: string | null
  queued_at: ISODate | null
  started_at: ISODate | null
  finished_at: ISODate | null
  heartbeat_at: ISODate | null
  lease_expires_at: ISODate | null
  input_context_hash: string | null
  output_patch_hash: string | null
  error_type: string | null
  error_message: string | null
  created_at: ISODate
  updated_at: ISODate
}

export interface RunTaskAttempt {
  id: ID
  task_id: ID
  attempt: number
  status: string
  queue_task_id: string | null
  worker_id: string | null
  model: string | null
  prompt_version: string | null
  prompt_hash: string | null
  input_tokens: number
  output_tokens: number
  cached_tokens: number
  estimated_cost: number
  started_at: ISODate | null
  ended_at: ISODate | null
  duration_ms: number | null
  error_type: string | null
  error_message: string | null
}

export interface ActionResponse {
  run_id: ID
  task_id?: ID
  status: string
  message: string
}

export interface Health {
  status: 'ok' | 'degraded'
  checks: Record<string, string>
}

export interface ApiSettings {
  baseUrl: string
  apiKey: string
}
