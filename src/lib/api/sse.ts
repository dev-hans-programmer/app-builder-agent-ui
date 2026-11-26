import type { RunEvent } from '../../types/api'
import type { ApiClient } from './client'

interface StreamOptions {
  client: ApiClient
  runId: string
  signal: AbortSignal
  lastEventId?: number
  onEvent: (event: RunEvent) => void
  onConnectionChange?: (connected: boolean) => void
}

const wait = (milliseconds: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(resolve, milliseconds)
    signal.addEventListener('abort', () => {
      window.clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }, { once: true })
  })

export async function streamRunEvents(options: StreamOptions) {
  let cursor = options.lastEventId ?? 0

  while (!options.signal.aborted) {
    try {
      const headers = options.client.headers({ Accept: 'text/event-stream' })
      if (cursor > 0) headers.set('Last-Event-ID', String(cursor))
      const response = await fetch(options.client.url(`/api/v1/runs/${options.runId}/events/stream`), {
        headers,
        signal: options.signal,
      })
      if (!response.ok || !response.body) throw new Error(`Event stream failed (${response.status})`)
      options.onConnectionChange?.(true)

      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
      let buffer = ''
      while (!options.signal.aborted) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += value.replace(/\r\n/g, '\n')
        const frames = buffer.split('\n\n')
        buffer = frames.pop() ?? ''
        for (const frame of frames) {
          if (!frame || frame.startsWith(':')) continue
          const lines = frame.split('\n')
          const id = lines.find((line) => line.startsWith('id:'))?.slice(3).trim()
          const data = lines.filter((line) => line.startsWith('data:')).map((line) => line.slice(5).trimStart()).join('\n')
          if (!data) continue
          const event = JSON.parse(data) as RunEvent
          cursor = id ? Number(id) : event.id
          options.onEvent(event)
        }
      }
    } catch (error) {
      if (options.signal.aborted) return
      console.warn('Event stream disconnected; reconnecting.', error)
    } finally {
      options.onConnectionChange?.(false)
    }
    try {
      await wait(1_500, options.signal)
    } catch {
      return
    }
  }
}
