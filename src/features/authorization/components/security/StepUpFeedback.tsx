import { ActionFeedback } from '../../../../components/StatusMessage.tsx'
import type { ErrorCode } from '../../../../utils/appError.ts'
import { ReauthPrompt } from './ReauthPrompt.tsx'

type StepUpFeedbackProps = {
  error: string | null
  errorCode: ErrorCode | null
  success?: string | false | null
}

export function StepUpFeedback({ error, errorCode, success }: StepUpFeedbackProps) {
  return (
    <>
      <ActionFeedback error={error} success={success} />
      {errorCode === 'reauthRequired' && <ReauthPrompt />}
    </>
  )
}
