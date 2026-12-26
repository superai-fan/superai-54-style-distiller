import { afterEach, describe, expect, it } from 'vitest'
import { createBridgeServer } from '../src/server.js'

const servers: ReturnType<typeof createBridgeServer>[] = []
async function start() { const server = createBridgeServer(); servers.push(server); await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve())); return `http://127.0.0.1:${server.port()}` }
async function request(base: string, path: string, init?: RequestInit) { const response = await fetch(base + path, init); return { response, body: await response.json() as any } }
afterEach(async () => { await Promise.all(servers.splice(0).map((server) => new Promise<void>((resolve) => server.close(() => resolve())))) })

describe('bridge HTTP contract', () => {
  it('reports health and manages presets', async () => { const base = await start(); const health = await request(base, '/api/health'); expect(health.body.status).toBe('ok'); expect(health.body.mode).toBe('mock'); const bad = await request(base, '/api/presets', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }); expect(bad.response.status).toBe(400); const made = await request(base, '/api/presets', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Test', metrics: { profile: [1, 2, 3] } }) }); expect(made.response.status).toBe(201); expect((await request(base, '/api/presets')).body.presets).toHaveLength(1); expect((await request(base, `/api/presets/${made.body.preset.id}`, { method: 'DELETE' })).response.status).toBe(200) })
  it('validates batch and runs jobs', async () => { const base = await start(); const empty = await request(base, '/api/batch', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items: [], styleId: 'x' }) }); expect(empty.response.status).toBe(400); const created = await request(base, '/api/batch', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items: ['one', 'two'], styleId: 'x' }) }); expect(created.response.status).toBe(201); expect(created.body.jobIds).toHaveLength(2); const job = await request(base, `/api/jobs/${created.body.jobIds[0]}`); expect(job.body.job.type).toBe('generate_draft') })
  it('streams SSE progress and completion', async () => { const base = await start(); const created = await request(base, '/api/jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'distill_dna', input: { samples: ['A sentence.'] } }) }); const response = await fetch(`${base}/api/jobs/${created.body.job.id}/events`); const reader = response.body!.getReader(); const decoder = new TextDecoder(); let text = ''; const deadline = Date.now() + 3000; while (!text.includes('event: completed') && Date.now() < deadline) { const next = await reader.read(); if (next.done) break; text += decoder.decode(next.value); } expect(response.headers.get('content-type')).toContain('text/event-stream'); expect(text).toContain('event: progress'); expect(text).toContain('event: completed'); await reader.cancel() })
  it('rejects malformed payloads and unknown resources, with CORS headers', async () => {
    const base = await start()
    const malformed = await request(base, '/api/jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{' })
    expect(malformed.response.status).toBe(400)
    expect(malformed.response.headers.get('access-control-allow-origin')).toBe('*')
    const invalid = await request(base, '/api/jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'not_a_job' }) })
    expect(invalid.response.status).toBe(400)
    expect((await request(base, '/api/jobs/unknown')).response.status).toBe(404)
    expect((await request(base, '/api/jobs/unknown/events')).response.status).toBe(404)
    expect((await request(base, '/api/presets/unknown', { method: 'DELETE' })).response.status).toBe(404)
    const preflight = await fetch(base + '/api/health', { method: 'OPTIONS' })
    expect(preflight.status).toBe(204)
    expect(preflight.headers.get('access-control-allow-methods')).toContain('POST')
  })
  it('cancels a queued job and emits no completion after an SSE disconnect', async () => {
    const base = await start()
    const created = await request(base, '/api/jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'generate_draft', input: {} }) })
    const controller = new AbortController()
    const stream = await fetch(`${base}/api/jobs/${created.body.job.id}/events`, { signal: controller.signal })
    expect(stream.headers.get('content-type')).toContain('text/event-stream')
    controller.abort()
    const cancelled = await request(base, `/api/jobs/${created.body.job.id}/cancel`, { method: 'POST' })
    expect(cancelled.body.job.status).toBe('cancelled')
    await new Promise((resolve) => setTimeout(resolve, 100))
    const final = await request(base, `/api/jobs/${created.body.job.id}`)
    expect(final.body.job.status).toBe('cancelled')
    expect(final.body.job.output).toBeUndefined()
  })
})
