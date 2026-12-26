import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { randomUUID } from 'node:crypto'
import { LiveAdapter, type UpstreamAdapter } from './upstreamAdapter.js'
import type { Job, JobEvent, JobType, Preset } from './types.js'

const jobTypes = new Set<JobType>(['analyze_samples', 'distill_dna', 'generate_draft', 'score_fit'])
const json = (res: ServerResponse, status: number, value: unknown) => { res.statusCode = status; res.setHeader('content-type', 'application/json; charset=utf-8'); res.end(JSON.stringify(value)) }
const now = () => new Date().toISOString()

export type BridgeOptions = { port?: number; adapter?: UpstreamAdapter }
export type BridgeHandle = Server & { port: () => number }

export function createBridgeServer(options: BridgeOptions = {}): BridgeHandle {
  const adapter = options.adapter ?? new LiveAdapter()
  const presets = new Map<string, Preset>()
  const jobs = new Map<string, Job>()
  const streams = new Map<string, Set<ServerResponse>>()
  const started = Date.now()

  const emit = (id: string, event: JobEvent['event'], data: Record<string, unknown>) => {
    const set = streams.get(id)
    if (!set) return
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
    for (const res of set) res.write(payload)
  }
  const update = (id: string, patch: Partial<Job>) => { const job = jobs.get(id); if (job) { Object.assign(job, patch, { updatedAt: now() }); jobs.set(id, job) } }
  const closeStreams = (id: string) => { const set = streams.get(id); if (!set) return; for (const res of set) res.end(); streams.delete(id) }
  const process = async (job: Job) => {
    update(job.id, { status: 'running', progress: 5 }); emit(job.id, 'progress', { jobId: job.id, progress: 5 })
    try {
      const result = await adapter.run({ type: job.type, input: job.input }, (progress, message) => {
        const current = jobs.get(job.id)
        if (!current || current.status === 'cancelled') return
        update(job.id, { progress }); emit(job.id, 'progress', { jobId: job.id, progress }); emit(job.id, 'log', { jobId: job.id, message })
      })
      const current = jobs.get(job.id)
      if (!current || current.status === 'cancelled') return
      update(job.id, { status: 'completed', progress: 100, output: result.output }); emit(job.id, 'progress', { jobId: job.id, progress: 100 }); emit(job.id, 'completed', { job: jobs.get(job.id) }); closeStreams(job.id)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Job failed'
      update(job.id, { status: 'failed', error: message }); emit(job.id, 'error', { jobId: job.id, error: message }); closeStreams(job.id)
    }
  }
  const body = async (req: IncomingMessage) => {
    let text = ''; for await (const chunk of req) { text += chunk; if (text.length > 2_000_000) throw new Error('request too large') }
    if (!text) return {}
    try { return JSON.parse(text) as Record<string, unknown> } catch { throw new Error('invalid JSON') }
  }
  const validInput = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
  const handler = async (req: IncomingMessage, res: ServerResponse) => {
    const method = req.method ?? 'GET'; const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`); const parts = url.pathname.split('/').filter(Boolean)
    if (method === 'OPTIONS') { res.statusCode = 204; res.setHeader('access-control-allow-origin', '*'); res.setHeader('access-control-allow-methods', 'GET,POST,DELETE,OPTIONS'); res.setHeader('access-control-allow-headers', 'content-type'); return res.end() }
    res.setHeader('access-control-allow-origin', '*')
    try {
      if (method === 'GET' && url.pathname === '/api/health') return json(res, 200, { status: 'ok', mode: adapter.mode, uptimeSec: Math.floor((Date.now() - started) / 1000), queueDepth: [...jobs.values()].filter((j) => j.status === 'queued' || j.status === 'running').length })
      if (method === 'GET' && url.pathname === '/api/presets') return json(res, 200, { presets: [...presets.values()] })
      if (method === 'POST' && url.pathname === '/api/presets') { const input = await body(req); if (typeof input.name !== 'string' || !input.name.trim() || !validInput(input.metrics)) return json(res, 400, { error: 'name and metrics are required' }); const preset: Preset = { id: typeof input.id === 'string' && input.id ? input.id : `preset_${randomUUID()}`, name: input.name.trim(), metrics: input.metrics, ...(typeof input.kind === 'number' ? { kind: input.kind } : {}), ...(typeof input.rule === 'string' ? { rule: input.rule } : {}) }; presets.set(preset.id, preset); return json(res, 201, { preset }) }
      if (method === 'DELETE' && parts[0] === 'api' && parts[1] === 'presets' && parts.length === 3) { if (!presets.delete(parts[2])) return json(res, 404, { error: 'preset not found' }); return json(res, 200, { deleted: parts[2] }) }
      if (method === 'POST' && url.pathname === '/api/jobs') { const input = await body(req); if (typeof input.type !== 'string' || !jobTypes.has(input.type as JobType)) return json(res, 400, { error: 'invalid job type' }); const job: Job = { id: `job_${randomUUID()}`, type: input.type as JobType, status: 'queued', progress: 0, createdAt: now(), updatedAt: now(), input: validInput(input.input) ? input.input : input }; jobs.set(job.id, job); queueMicrotask(() => void process(job)); return json(res, 201, { job }) }
      if (method === 'POST' && url.pathname === '/api/batch') { const input = await body(req); const items = input.items; if (!Array.isArray(items) || items.length === 0 || items.length > 100 || typeof input.styleId !== 'string' || items.some((item) => typeof item !== 'string' || !item.trim())) return json(res, 400, { error: 'styleId and a non-empty items array are required' }); const created: Job[] = items.map((topic) => { const job: Job = { id: `job_${randomUUID()}`, type: 'generate_draft', status: 'queued', progress: 0, createdAt: now(), updatedAt: now(), input: { styleId: input.styleId, topic } }; jobs.set(job.id, job); queueMicrotask(() => void process(job)); return job }); return json(res, 201, { jobIds: created.map((j) => j.id), jobs: created }) }
      if (method === 'GET' && url.pathname === '/api/jobs') return json(res, 200, { jobs: [...jobs.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) })
      if (parts[0] === 'api' && parts[1] === 'jobs' && parts[2]) {
        const id = parts[2]; const job = jobs.get(id); if (!job) return json(res, 404, { error: 'job not found' })
        if (method === 'GET' && parts[3] === 'events') { res.statusCode = 200; res.setHeader('content-type', 'text/event-stream; charset=utf-8'); res.setHeader('cache-control', 'no-cache'); res.setHeader('connection', 'keep-alive'); res.flushHeaders(); const set = streams.get(id) ?? new Set<ServerResponse>(); set.add(res); streams.set(id, set); res.write(`event: snapshot\ndata: ${JSON.stringify({ job })}\n\n`); const close = () => { set.delete(res); if (!set.size) streams.delete(id) }; req.on('close', close); if (job.status === 'completed' || job.status === 'cancelled' || job.status === 'failed') { emit(id, job.status === 'completed' ? 'completed' : job.status === 'cancelled' ? 'cancelled' : 'error', { job }); setTimeout(() => { res.end(); close() }, 0) } return }
        if (method === 'GET' && parts.length === 3) return json(res, 200, { job })
        if (method === 'POST' && parts[3] === 'cancel') { if (job.status === 'completed' || job.status === 'failed') return json(res, 409, { error: 'job is already finished', job }); update(id, { status: 'cancelled' }); emit(id, 'cancelled', { job: jobs.get(id) }); closeStreams(id); return json(res, 200, { job: jobs.get(id) }) }
      }
      return json(res, 404, { error: 'not found' })
    } catch (error) { return json(res, 400, { error: error instanceof Error ? error.message : 'bad request' }) }
  }
  const server = createServer((req, res) => { void handler(req, res) }) as BridgeHandle
  server.port = () => { const address = server.address(); return address && typeof address !== 'string' ? address.port : 0 }
  return server
}

if (import.meta.url === `file://${process.argv[1]}`) createBridgeServer().listen(Number(process.env.PORT ?? 8787), '127.0.0.1')
