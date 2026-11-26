import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiClient } from './client'
import { api } from './endpoints'

afterEach(() => vi.unstubAllGlobals())

describe('ApiClient', () => {
  it('adds the configured base URL and API key', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: 'ok' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }))
    vi.stubGlobal('fetch', fetchMock)
    const client = new ApiClient({ baseUrl: 'https://control.example/', apiKey: 'secret' })

    await client.get('/health/live')

    expect(fetchMock).toHaveBeenCalledWith('https://control.example/health/live', expect.objectContaining({
      headers: expect.any(Headers),
    }))
    const headers = fetchMock.mock.calls[0][1].headers as Headers
    expect(headers.get('X-API-Key')).toBe('secret')
  })

  it('normalizes the application error envelope', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      error: { code: 'conflict', message: 'Run is already completed' },
    }), { status: 409, headers: { 'Content-Type': 'application/json' } })))

    await expect(new ApiClient({ baseUrl: '', apiKey: '' }).post('/api/v1/runs/id/cancel')).rejects.toEqual(
      expect.objectContaining({ status: 409, code: 'conflict', message: 'Run is already completed' }),
    )
  })

  it('maps project-run history parameters to the backend contract', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('[]', {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }))
    vi.stubGlobal('fetch', fetchMock)

    await api(new ApiClient({ baseUrl: '', apiKey: '' })).projects.runs('project-1', 20, 50)

    expect(fetchMock).toHaveBeenCalledWith('/api/v1/projects/project-1/runs?offset=20&limit=50', expect.any(Object))
  })
})
