import type { Absence } from '../../../domain/absence.ts'

export interface AbsenceRepository {
  get(): Promise<Absence | null>
  set(until: string | null): Promise<Absence>
  end(): Promise<void>
}
