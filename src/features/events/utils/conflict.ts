import { hasErrorCode } from '../../../utils/apiError.ts'

export const isEventChanged = (error: unknown) => hasErrorCode(error, 'eventChanged')
