import { useState } from 'react'
import { Form } from '../../../../components/Form.tsx'
import { PageSection } from '../../../../components/PageSection.tsx'
import { ActionFeedback } from '../../../../components/StatusMessage.tsx'
import { useForm } from '../../../../hooks/useForm.ts'
import { useI18n } from '../../../../i18n/index.ts'
import type { SecurityActions, TwoFactorSetup as Setup } from '../../types/auth.ts'
import { formatSecret, isTwoFactorCode, normalizeTwoFactorCode } from '../../utils/twoFactor.ts'
import { useStepUp } from '../../hooks/useStepUp.ts'
import { StepUpFeedback } from './StepUpFeedback.tsx'
import { StepUpPasswordField } from './StepUpPasswordField.tsx'
import { QrCode } from './QrCode.tsx'
import { RecoveryCodeList } from './RecoveryCodeList.tsx'
import { TwoFactorCodeField } from './TwoFactorCodeField.tsx'
import { FormActions } from '../../../../components/FormActions.tsx'

type TwoFactorSetupProps = {
  security: SecurityActions
  onEnabled: () => Promise<void>
}

export function TwoFactorSetup({ security, onEnabled }: TwoFactorSetupProps) {
  const { m } = useI18n()
  const text = m.security.twoFactor
  const [setup, setSetup] = useState<Setup | null>(null)
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null)

  const stepUp = useStepUp()
  const start = useForm({
    initialValues: { password: '' },
    validate: ({ password }) => ({ password: stepUp.validate(password) }),
    onSubmit: async ({ password }) => setSetup(await security.startTwoFactorSetup(stepUp.input(password))),
  })

  const confirm = useForm({
    initialValues: { code: '' },
    validate: ({ code }) => (isTwoFactorCode(code) ? {} : { code: text.invalidCode }),
    onSubmit: async ({ code }) => setRecoveryCodes(await security.confirmTwoFactor(normalizeTwoFactorCode(code))),
  })

  const finish = useForm({ initialValues: {}, validate: () => ({}), onSubmit: onEnabled })

  if (recoveryCodes)
    return (
      <PageSection title={text.recoveryTitle} description={text.enabledNotice}>
        <RecoveryCodeList codes={recoveryCodes} />
        <Form onSubmit={finish.handleSubmit}>
          <ActionFeedback error={finish.error} />
          <FormActions isPending={finish.isPending} submitLabel={text.done} />
        </Form>
      </PageSection>
    )

  if (setup)
    return (
      <PageSection title={text.scanTitle} description={text.scanDescription}>
        <div className="twoFactorSetup">
          <QrCode value={setup.otpauthUri} label={text.qrLabel} />
          <div className="twoFactorSecret">
            <span className="formHint">{text.secretLabel}</span>
            <code>{formatSecret(setup.secret)}</code>
          </div>
        </div>
        <Form onSubmit={confirm.handleSubmit}>
          <TwoFactorCodeField {...confirm.bind('code')} autoFocus />
          <ActionFeedback error={confirm.error} />
          <FormActions
            isPending={confirm.isPending}
            onCancel={() => setSetup(null)}
            submitLabel={text.enable}
            pendingLabel={text.checking}
          />
        </Form>
      </PageSection>
    )

  return (
    <PageSection
      title={text.setUpTitle}
      description={stepUp.needsPassword ? text.setUpDescription : text.setUpDescriptionWithoutPassword}
    >
      <Form onSubmit={start.handleSubmit}>
        <StepUpPasswordField {...start.bind('password')} autoFocus />
        <StepUpFeedback error={start.error} errorCode={start.errorCode} />
        <FormActions isPending={start.isPending} submitLabel={text.start} pendingLabel={text.preparing} />
      </Form>
    </PageSection>
  )
}
