import { createContext, use } from 'react'
import type { useAbsenceState } from '../hooks/useAbsenceState.ts'

export type AbsenceContextValue = ReturnType<typeof useAbsenceState>

const unavailable = async () => {
  throw new Error('Absence is not available.')
}

const DISABLED: AbsenceContextValue = {
  isAvailable: false,
  absence: null,
  error: null,
  set: unavailable,
  end: unavailable,
}

export const AbsenceContext = createContext<AbsenceContextValue>(DISABLED)

export const useAbsence = () => use(AbsenceContext)
