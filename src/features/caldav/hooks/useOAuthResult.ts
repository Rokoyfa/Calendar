import { useEffect, useState } from 'react'
import { OAUTH_RESULT_PARAM } from '../utils/caldav.ts'

const readResult = () =>
  typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get(OAUTH_RESULT_PARAM)

export function useOAuthResult() {
  const [result] = useState(readResult)

  useEffect(() => {
    if (result === null) return
    const url = new URL(window.location.href)
    url.searchParams.delete(OAUTH_RESULT_PARAM)
    window.history.replaceState(window.history.state, '', url)
  }, [result])

  return result
}
