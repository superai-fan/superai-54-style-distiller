import type { JobType } from './types.js'

export type AdapterInput = { type: JobType; input: Record<string, unknown> }
export type AdapterResult = { output: unknown; logs: string[] }

export interface UpstreamAdapter {
  readonly mode: 'mock' | 'proxy'
  run(input: AdapterInput, onProgress?: (progress: number, message: string) => void): Promise<AdapterResult>
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

function mockOutput(type: JobType, input: Record<string, unknown>) {
  if (type === 'analyze_samples' || type === 'distill_dna') {
    const samples = Array.isArray(input.samples) ? input.samples : []
    const text = samples.map((sample) => typeof sample === 'string' ? sample : String((sample as Record<string, unknown>)?.body ?? '')).join(' ')
    const sentences = text.split(/[。！？.!?]+/).map((part) => part.trim()).filter(Boolean)
    const avg = sentences.length ? Math.round(sentences.reduce((sum, part) => sum + part.length, 0) / sentences.length * 10) / 10 : 0
    return { avg, short: sentences.length ? Math.round(sentences.filter((part) => part.length <= 12).length / sentences.length * 100) : 0, profile: [50, 50, 50, 50, 50], phrases: [], sampleCount: samples.length }
  }
  if (type === 'generate_draft') return { draft: `围绕${String(input.topic ?? '新主题')}，先找到一个今天可以完成的具体动作。\n\n从小处开始，记录变化，再根据反馈调整节奏。` }
  return { score: 82, alignment: true, rhythm: 80, length: 84 }
}

export class LiveAdapter implements UpstreamAdapter {
  readonly mode = process.env.UPSTREAM_BASE_URL ? 'proxy' as const : 'mock' as const
  async run(request: AdapterInput, onProgress?: (progress: number, message: string) => void): Promise<AdapterResult> {
    const base = process.env.UPSTREAM_BASE_URL
    if (!base) return this.mock(request, onProgress)
    try {
      const response = await fetch(`${base.replace(/\/$/, '')}/v1/chat/completions`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: JSON.stringify(request.input) }], stream: false }),
      })
      if (!response.ok) throw new Error(`upstream returned ${response.status}`)
      const json = await response.json() as Record<string, unknown>
      return { output: json, logs: ['Proxy upstream completed'] }
    } catch (error) {
      onProgress?.(20, 'Proxy unavailable; using offline simulator')
      const result = await this.mock(request, onProgress)
      result.logs.unshift(error instanceof Error ? error.message : 'Proxy request failed')
      return result
    }
  }
  private async mock(request: AdapterInput, onProgress?: (progress: number, message: string) => void): Promise<AdapterResult> {
    const logs: string[] = []
    for (const progress of [20, 45, 70]) {
      await wait(25)
      const message = progress === 20 ? 'Analyzing local input' : progress === 45 ? 'Building deterministic result' : 'Finalizing output'
      logs.push(message)
      onProgress?.(progress, message)
    }
    return { output: mockOutput(request.type, request.input), logs }
  }
}
