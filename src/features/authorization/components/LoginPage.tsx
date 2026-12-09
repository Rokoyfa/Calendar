import { useState } from 'react'
import { Link } from 'react-router'
import { useFeatures } from '../../../context/HostContext.ts'
import { useI18n } from '../../../i18n/index.ts'
import { Button } from '../../../components/Button.tsx'
import { Form } from '../../../components/Form.tsx'
import { PageLayout } from '../../../components/PageLayout.tsx'
import { ActionFeedback } from '../../../components/StatusMessage.tsx'
import { ROUTES, withRedirect } from '../../../config/routes.ts'
import { useForm } from '../../../hooks/useForm.ts'
import { useUrlResult } from '../../../hooks/useUrlResult.ts'
import { isErrorCode } from '../../../utils/appError.ts'
import { SIGN_IN_RESULT_PARAM } from '../../../utils/oauth.ts'
import { useAuth } from '../hooks/useAuth.ts'
import { useRedirectTarget } from '../hooks/useRedirectTarget.ts'
import type { LoginInput } from '../types/auth.ts'
import { normalizeEmail, validateLogin } from '../utils/validation.ts'
import { CurrentPasswordField, EmailField } from './AuthFields.tsx'
import { SocialSignIn } from './SocialSignIn.tsx'
import { TwoFactorLoginStep } from './security/TwoFactorLoginStep.tsx'

const EMPTY_LOGIN: LoginInput = { email: '', password: '' }

const TWO_FACTOR = 'twoFactor'
const SUCCESS_RESULTS = new Set(['signedIn', 'signedUp', TWO_FACTOR])
const COOKIE_CHALLENGE = ''

export function LoginPage() {
  const { m } = useI18n()
  const { login } = useAuth()
  const { registration } = useFeatures()
  const { redirectTo, continueToTarget } = useRedirectTarget()
  const socialResult = useUrlResult(SIGN_IN_RESULT_PARAM)
  const [challenge, setChallenge] = useState<string | null>(socialResult === TWO_FACTOR ? COOKIE_CHALLENGE : null)
  const socialError =
    socialResult === null || SUCCESS_RESULTS.has(socialResult)
      ? null
      : m.errors[isErrorCode(socialResult) ? socialResult : 'oauthFailed']
  const { bind, handleSubmit, isPending, error } = useForm({
    initialValues: EMPTY_LOGIN,
    validate: (input) => validateLogin(input, m),
    prepare: (input) => ({ ...input, email: normalizeEmail(input.email) }),
    onSubmit: async (input) => {
      const result = await login(input)
      if ('twoFactorRequired' in result) {
        setChallenge(result.challenge)
        return
      }
      await continueToTarget()
    },
  })

  if (challenge !== null)
    return (
      <PageLayout title={m.security.twoFactor.loginTitle}>
        <TwoFactorLoginStep
          challenge={challenge || undefined}
          onDone={continueToTarget}
          onRestart={() => setChallenge(null)}
        />
      </PageLayout>
    )

  return (
    <PageLayout
      title={m.auth.login.title}
      footer={
        registration && (
          <>
            {m.auth.login.noAccount}{' '}
            <Link to={withRedirect(ROUTES.register, redirectTo)}>{m.auth.login.registerLink}</Link>
          </>
        )
      }
    >
      <Form onSubmit={handleSubmit}>
        <EmailField {...bind('email')} autoFocus />
        <CurrentPasswordField {...bind('password')} />
        <Link to={ROUTES.forgotPassword} className="formLink">
          {m.auth.login.forgotPassword}
        </Link>
        <ActionFeedback error={error} />
        <Button type="submit" block isPending={isPending} pendingLabel={m.auth.login.pending}>
          {m.auth.login.submit}
        </Button>
      </Form>
      <SocialSignIn mode="signIn" error={socialError} />
    </PageLayout>
  )
}
