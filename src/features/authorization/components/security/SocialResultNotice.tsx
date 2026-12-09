import { ActionFeedback } from '../../../../components/StatusMessage.tsx'
import { useUrlResult } from '../../../../hooks/useUrlResult.ts'
import { useI18n } from '../../../../i18n/index.ts'
import { isErrorCode } from '../../../../utils/appError.ts'
import { SIGN_IN_RESULT_PARAM } from '../../../../utils/oauth.ts'

const SUCCESS = ['linked', 'reauthenticated'] as const

export function SocialResultNotice() {
  const { m } = useI18n()
  const result = useUrlResult(SIGN_IN_RESULT_PARAM)
  if (result === null) return null
  const success = SUCCESS.find((entry) => entry === result)
  return success ? (
    <ActionFeedback error={null} success={m.security.signInMethods[success]} />
  ) : (
    <ActionFeedback error={m.errors[isErrorCode(result) ? result : 'oauthFailed']} />
  )
}
