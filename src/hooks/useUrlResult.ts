import { useEffect, useState } from 'react'

const readParam = (param: string) =>
  typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get(param)

export function useUrlResult(param: string) {
  const [result] = useState(() => readParam(param))

  useEffect(() => {
    if (result === null) return
    const url = new URL(window.location.href)
    url.searchParams.delete(param)
    window.history.replaceState(window.history.state, '', url)
  }, [param, result])

  return result
}
