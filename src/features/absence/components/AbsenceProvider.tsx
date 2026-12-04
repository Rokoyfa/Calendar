import type { ReactNode } from 'react'
import { AbsenceContext } from '../context/AbsenceContext.ts'
import { useAbsenceState } from '../hooks/useAbsenceState.ts'

export function AbsenceProvider({ children }: { children: ReactNode }) {
  return <AbsenceContext value={useAbsenceState()}>{children}</AbsenceContext>
}
