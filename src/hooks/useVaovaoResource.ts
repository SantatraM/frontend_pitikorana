import { useCallback, useEffect, useState } from 'react'
import { useLatestRequest } from './useLatestRequest'

export function useVaovaoResource<T>(loader: () => Promise<T>) {
  const [state, setState] = useState<{ data: T | null; error: unknown; loading: boolean }>({ data: null, error: null, loading: true })
  const { startRequest, isCurrentRequest } = useLatestRequest()
  const reload = useCallback(async () => {
    const request = startRequest()
    setState((old) => ({ ...old, loading: true, error: null }))
    try {
      const data = await loader()
      if (isCurrentRequest(request)) setState({ data, error: null, loading: false })
    } catch (error) {
      if (isCurrentRequest(request)) setState((old) => ({ ...old, error, loading: false }))
    }
  }, [loader, startRequest, isCurrentRequest])
  useEffect(() => { void Promise.resolve().then(reload) }, [reload])
  return { ...state, reload }
}
