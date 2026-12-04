import { createContext, use } from 'react'
import type { useHostEventsState } from '../hooks/useHostEventsState.ts'

export type HostEventsContextValue = ReturnType<typeof useHostEventsState>

export const HostEventsContext = createContext<HostEventsContextValue>({ isAvailable: false, events: [] })

export const useHostEvents = () => use(HostEventsContext)
