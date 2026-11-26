import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useApi } from '../../app/ApiProvider'
import { streamRunEvents } from '../../lib/api/sse'
import { queryKeys } from '../../lib/queryKeys'

export function useRunStream(runId: string, enabled: boolean) {
  const { client } = useApi()
  const queryClient = useQueryClient()
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    void streamRunEvents({
      client,
      runId,
      signal: controller.signal,
      onConnectionChange: setConnected,
      onEvent: (event) => {
        queryClient.setQueryData(queryKeys.events(runId), (current: unknown) => {
          const events = (current as Array<typeof event> | undefined) ?? []
          return events.some((item) => item.id === event.id) ? events : [...events, event]
        })
        void queryClient.invalidateQueries({ queryKey: queryKeys.run(runId) })
        void queryClient.invalidateQueries({ queryKey: queryKeys.steps(runId) })
        void queryClient.invalidateQueries({ queryKey: queryKeys.tasks(runId) })
        void queryClient.invalidateQueries({ queryKey: queryKeys.artifacts(runId) })
      },
    })
    return () => controller.abort()
  }, [client, enabled, queryClient, runId])

  return enabled && connected
}
