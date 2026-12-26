export type BridgeJobType = 'analyze_samples' | 'distill_dna' | 'generate_draft' | 'score_fit'
export type BridgeJob = { id: string; type: BridgeJobType; status: string; progress: number; output?: unknown }
export type BridgeEvent = { event: string; data: Record<string, unknown> }

export class BridgeClient {
  constructor(readonly baseUrl = 'http://127.0.0.1:8787') {}
  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${this.baseUrl.replace(/\/$/, '')}${path}`, { ...init, headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) } })
    const data = await response.json() as T & { error?: string }
    if (!response.ok) throw new Error(data.error || `Bridge request failed (${response.status})`)
    return data
  }
  health() { return this.request<{ status: string; mode: string; queueDepth: number }>('/api/health') }
  createJob(type: BridgeJobType, input: Record<string, unknown>) { return this.request<{ job: BridgeJob }>('/api/jobs', { method: 'POST', body: JSON.stringify({ type, input }) }) }
  cancel(id: string) { return this.request<{ job: BridgeJob }>(`/api/jobs/${encodeURIComponent(id)}/cancel`, { method: 'POST' }) }
  events(id: string, onEvent: (event: BridgeEvent) => void, onError: () => void) {
    const source = new EventSource(`${this.baseUrl.replace(/\/$/, '')}/api/jobs/${encodeURIComponent(id)}/events`)
    const names = ['snapshot', 'progress', 'log', 'completed', 'cancelled', 'error']
    names.forEach((name) => source.addEventListener(name, (event) => { try { onEvent({ event: name, data: JSON.parse((event as MessageEvent).data) }) } catch { onError() } }))
    source.onerror = onError
    return () => source.close()
  }
}
