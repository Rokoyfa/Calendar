import { useCallback, useState } from 'react'
import { Button } from '../../../components/Button.tsx'
import { Checkbox } from '../../../components/Input.tsx'
import { ErrorMessage } from '../../../components/StatusMessage.tsx'
import { ROUTES, withRedirect } from '../../../config/routes.ts'
import { useFeatures } from '../../../context/HostContext.ts'
import { useAsyncAction } from '../../../hooks/useAsyncAction.ts'
import { useAsyncResource } from '../../../hooks/useAsyncResource.ts'
import { useOAuthRedirect } from '../../../hooks/useOAuthRedirect.ts'
import { useI18n } from '../../../i18n/index.ts'
import type { OAuthProvider } from '../../../utils/oauth.ts'
import { useAuth } from '../hooks/useAuth.ts'
import { useRedirectTarget } from '../hooks/useRedirectTarget.ts'
import { ProviderLogo } from '../../../components/ProviderLogo.tsx'

const NO_PROVIDERS: OAuthProvider[] = []

type SocialSignInProps = {
  mode: 'signIn' | 'signUp'
  error?: string | null
}

export function SocialSignIn({ mode, error = null }: SocialSignInProps) {
  const { m } = useI18n()
  const text = m.auth.social
  const { social } = useAuth()
  const { caldavAccounts } = useFeatures()
  const { redirectTo } = useRedirectTarget()
  const redirect = useOAuthRedirect()
  const [calendars, setCalendars] = useState(true)
  const load = useCallback(() => (social ? social.listProviders() : Promise.resolve(NO_PROVIDERS)), [social])
  const { data: providers } = useAsyncResource(load, NO_PROVIDERS)
  const start = useAsyncAction(async (provider: OAuthProvider) => {
    if (!social) return
    await redirect(
      (returnUrl) => social.start({ provider, purpose: 'signIn', calendars: caldavAccounts && calendars, returnUrl }),
      withRedirect(ROUTES.login, redirectTo),
    )
  })

  if (providers.length === 0) return <ErrorMessage message={error} />
  return (
    <div className="socialButtons">
      <span className="socialDivider">{text.or}</span>
      <ErrorMessage message={start.error ?? error} />
      {providers.map((provider) => (
        <Button
          key={provider}
          variant="outline"
          block
          disabled={start.isPending}
          onClick={() => void start.run(provider)}
        >
          <ProviderLogo provider={provider} />
          {start.isPending ? text.redirecting : text[mode][provider]}
        </Button>
      ))}
      {caldavAccounts && (
        <label className="checkRow">
          <Checkbox
            name="connectCalendars"
            checked={calendars}
            onChange={(event) => setCalendars(event.target.checked)}
          />
          <span>{text.connectCalendars}</span>
        </label>
      )}
    </div>
  )
}
