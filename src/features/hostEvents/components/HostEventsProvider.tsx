import type { ReactNode } from 'react'
import { HostEventsContext } from '../context/HostEventsContext.ts'
import { useHostEventsState } from '../hooks/useHostEventsState.ts'

export function HostEventsProvider({ children }: { children: ReactNode }) {
  return <HostEventsContext value={useHostEventsState()}>{children}</HostEventsContext>
}
