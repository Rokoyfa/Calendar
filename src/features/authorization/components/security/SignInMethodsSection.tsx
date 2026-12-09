import { useCallback, useState } from 'react'
import { Button } from '../../../../components/Button.tsx'
import { Form } from '../../../../components/Form.tsx'
import { FormActions } from '../../../../components/FormActions.tsx'
import { Modal } from '../../../../components/Modal.tsx'
import { PageSection } from '../../../../components/PageSection.tsx'
import { ErrorMessage } from '../../../../components/StatusMessage.tsx'
import { useViewerTimeZone } from '../../../../context/TimeZoneContext.ts'
import { useAsyncResource } from '../../../../hooks/useAsyncResource.ts'
import { useForm } from '../../../../hooks/useForm.ts'
import { useOAuthRedirect } from '../../../../hooks/useOAuthRedirect.ts'
import { useI18n } from '../../../../i18n/index.ts'
import type { OAuthProvider } from '../../../../utils/oauth.ts'
import { formatTimestamp } from '../../../../utils/timestamp.ts'
import { useStepUp } from '../../hooks/useStepUp.ts'
import type { SignInIdentity, SocialActions } from '../../types/auth.ts'
import { SocialResultNotice } from './SocialResultNotice.tsx'
import { StepUpFeedback } from './StepUpFeedback.tsx'
import { StepUpPasswordField } from './StepUpPasswordField.tsx'
import { ProviderLogo } from '../../../../components/ProviderLogo.tsx'

const NO_PROVIDERS: OAuthProvider[] = []
const NO_IDENTITIES: SignInIdentity[] = []

type Change = { kind: 'link'; provider: OAuthProvider } | { kind: 'remove'; identity: SignInIdentity }

type ChangeModalProps = {
  social: SocialActions
  change: Change
  onClose: () => void
  onRemoved: () => void
}

function ChangeModal({ social, change, onClose, onRemoved }: ChangeModalProps) {
  const { m } = useI18n()
  const text = m.security.signInMethods
  const names = m.caldav.accounts.providers
  const stepUp = useStepUp()
  const redirect = useOAuthRedirect()
  const form = useForm({
    initialValues: { password: '' },
    validate: ({ password }) => ({ password: stepUp.validate(password) }),
    onSubmit: async ({ password }) => {
      const input = stepUp.input(password)
      if (change.kind === 'link')
        return redirect((returnUrl) =>
          social.start({ ...input, provider: change.provider, purpose: 'link', returnUrl }),
        )
      await social.removeIdentity(change.identity.id, input)
      onRemoved()
    },
  })
  const isLink = change.kind === 'link'

  return (
    <Modal title={isLink ? text.linkTitle : text.removeTitle} variant={isLink ? 'default' : 'danger'} onClose={onClose}>
      <Form onSubmit={form.handleSubmit}>
        <p>
          {isLink
            ? text.linkMessage(names[change.provider])
            : text.removeMessage(names[change.identity.provider], change.identity.email)}
        </p>
        <StepUpPasswordField {...form.bind('password')} data-autofocus />
        <StepUpFeedback error={form.error} errorCode={form.errorCode} />
        <FormActions
          isPending={form.isPending}
          onCancel={onClose}
          variant={isLink ? 'primary' : 'danger'}
          submitLabel={isLink ? text.link : text.remove}
          pendingLabel={isLink ? m.auth.social.redirecting : text.removing}
        />
      </Form>
    </Modal>
  )
}

export function SignInMethodsSection({ social }: { social: SocialActions }) {
  const { m, locale } = useI18n()
  const text = m.security.signInMethods
  const names = m.caldav.accounts.providers
  const timeZone = useViewerTimeZone()
  const loadProviders = useCallback(() => social.listProviders(), [social])
  const loadIdentities = useCallback(() => social.listIdentities(), [social])
  const { data: providers } = useAsyncResource(loadProviders, NO_PROVIDERS)
  const { data: identities, error, isLoading, reload } = useAsyncResource(loadIdentities, NO_IDENTITIES)
  const [change, setChange] = useState<Change | null>(null)

  if (providers.length === 0 && identities.length === 0) return null
  const time = (iso: string) => formatTimestamp(iso, locale, timeZone)

  return (
    <PageSection title={text.title} description={text.description}>
      <SocialResultNotice />
      <ErrorMessage message={error} />
      {isLoading && identities.length === 0 ? (
        <p className="formHint">{m.common.loading}</p>
      ) : identities.length === 0 ? (
        <p className="formHint">{text.empty}</p>
      ) : (
        <ul className="sessionList">
          {identities.map((identity) => (
            <li key={identity.id} className="sessionItem">
              <div className="sessionInfo">
                <span className="sessionDevice">{`${names[identity.provider]} · ${identity.email}`}</span>
                <span className="formHint">
                  {[
                    text.linkedOn(time(identity.createdAt)),
                    identity.lastUsedAt && text.lastUsed(time(identity.lastUsedAt)),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
              <Button variant="outline" onClick={() => setChange({ kind: 'remove', identity })}>
                {text.remove}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {providers.length > 0 && (
        <div className="buttonRow">
          {providers.map((provider) => (
            <Button key={provider} variant="outline" onClick={() => setChange({ kind: 'link', provider })}>
              <ProviderLogo provider={provider} />
              {text.linkWith[provider]}
            </Button>
          ))}
        </div>
      )}
      {change && (
        <ChangeModal
          social={social}
          change={change}
          onClose={() => setChange(null)}
          onRemoved={() => {
            setChange(null)
            reload()
          }}
        />
      )}
    </PageSection>
  )
}
