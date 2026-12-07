import * as React from "react"

export type AsyncStatus = "idle" | "loading" | "success" | "error"

export type AsyncState<T> = {
  status: AsyncStatus
  data: T | null
  error: Error | null
}

export type UseAsyncDataResult<T> = AsyncState<T> & {
  reload: () => void
}

/**
 * Small generic async loader used by module pages.
 * It intentionally has no data-layer semantics (no query keys, no cache invalidation),
 * because EMS does not use React Query.
 */
export function useAsyncData<T>(load: () => Promise<T>, deps: React.DependencyList): UseAsyncDataResult<T> {
  const [state, setState] = React.useState<AsyncState<T>>({ status: "loading", data: null, error: null })
  const [nonce, setNonce] = React.useState(0)

  React.useEffect(() => {
    let active = true

    setState((previous) => ({
      ...previous,
      // Do not replace already rendered data with a loading state during a
      // background refresh. The initial request still shows the loader.
      status: previous.data === null ? "loading" : previous.status,
      error: null,
    }))

    load()
      .then((data) => {
        if (active) {
          setState({ status: "success", data, error: null })
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setState({
            status: "error",
            data: null,
            error: cause instanceof Error ? cause : new Error("Не вдалося виконати запит"),
          })
        }
      })

    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce])

  const reload = React.useCallback(() => {
    setNonce((value) => value + 1)
  }, [])

  return { ...state, reload }
}
