export type JobType = 'analyze_samples' | 'distill_dna' | 'generate_draft' | 'score_fit'
export type JobStatus = 'queued' | 'running' | 'completed' | 'cancelled' | 'failed'
export type Preset = {
  id: string
  name: string
  kind?: number
  metrics: Record<string, unknown>
  rule?: string
}
export type Job = {
  id: string
  type: JobType
  status: JobStatus
  progress: number
  createdAt: string
  updatedAt: string
  input: Record<string, unknown>
  output?: unknown
  error?: string
}
export type JobEvent = {
  event: 'progress' | 'log' | 'completed' | 'cancelled' | 'error'
  data: Record<string, unknown>
}
