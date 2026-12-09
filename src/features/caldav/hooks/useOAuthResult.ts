import { useUrlResult } from '../../../hooks/useUrlResult.ts'
import { OAUTH_RESULT_PARAM } from '../../../utils/oauth.ts'

export const useOAuthResult = () => useUrlResult(OAUTH_RESULT_PARAM)
