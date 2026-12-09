import { useState } from 'react'
import { Button } from '../../../../components/Button.tsx'
import { Form } from '../../../../components/Form.tsx'
import { PageSection } from '../../../../components/PageSection.tsx'
import { useForm } from '../../../../hooks/useForm.ts'
import { useI18n } from '../../../../i18n/index.ts'
import type { SecurityActions, TwoFactorState } from '../../types/auth.ts'
import {
  isRecoveryCode,
  isTwoFactorCode,
  normalizeRecoveryCode,
  normalizeTwoFactorCode,
} from '../../utils/twoFactor.ts'
import { useStepUp } from '../../hooks/useStepUp.ts'
import { StepUpFeedback } from './StepUpFeedback.tsx'
import { StepUpPasswordField } from './StepUpPasswordField.tsx'
import { RecoveryCodeList } from './RecoveryCodeList.tsx'
import { TwoFactorCodeField } from './TwoFactorCodeField.tsx'
import { FormActions } from '../../../../components/FormActions.tsx'
import { TextButton } from '../../../../components/TextButton.tsx'

type TwoFactorManageProps = {
  security: SecurityActions
  state: TwoFactorState
  onChanged: () => Promise<void>
}

export function TwoFactorManage({ security, state, onChanged }: TwoFactorManageProps) {
  const { m } = useI18n()
  const text = m.security.twoFactor
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null)
  const [useRecovery, setUseRecovery] = useState(false)
  const stepUp = useStepUp()

  const renew = useForm({
    initialValues: { password: '' },
    validate: ({ password }) => ({ password: stepUp.validate(password) }),
    onSubmit: async ({ password }) => {
      setRecoveryCodes(await security.renewRecoveryCodes(stepUp.input(password)))
      renew.reset()
      await onChanged()
    },
  })

  const disable = useForm({
    initialValues: { password: '', code: '' },
    validate: ({ password, code }) => ({
      password: stepUp.validate(password),
      code: (useRecovery ? isRecoveryCode(code) : isTwoFactorCode(code))
        ? undefined
        : useRecovery
          ? text.invalidRecovery
          : text.invalidCode,
    }),
    onSubmit: async ({ password, code }) => {
      await security.disableTwoFactor(
        useRecovery
          ? { ...stepUp.input(password), recoveryCode: normalizeRecoveryCode(code) }
          : { ...stepUp.input(password), code: normalizeTwoFactorCode(code) },
      )
      await onChanged()
    },
  })

  return (
    <>
      <PageSection title={text.title} description={text.statusOn(state.recoveryCodesLeft)}>
        <p className="statusBadge statusBadge--on">{text.on}</p>
      </PageSection>
      <PageSection title={text.renewTitle} description={text.renewDescription}>
        {recoveryCodes ? (
          <>
            <RecoveryCodeList codes={recoveryCodes} />
            <div className="formActions">
              <Button variant="secondary" onClick={() => setRecoveryCodes(null)}>
                {text.done}
              </Button>
            </div>
          </>
        ) : (
          <Form onSubmit={renew.handleSubmit}>
            <StepUpPasswordField {...renew.bind('password')} />
            <StepUpFeedback error={renew.error} errorCode={renew.errorCode} />
            <FormActions
              isPending={renew.isPending}
              variant="outline"
              submitLabel={text.renew}
              pendingLabel={text.preparing}
            />
          </Form>
        )}
      </PageSection>
      <PageSection title={text.disableTitle} description={text.disableDescription} tone="danger">
        <Form onSubmit={disable.handleSubmit}>
          <StepUpPasswordField {...disable.bind('password')} />
          <TwoFactorCodeField key={String(useRecovery)} recovery={useRecovery} {...disable.bind('code')} />
          <TextButton onClick={() => setUseRecovery((current) => !current)}>
            {useRecovery ? text.useCode : text.useRecovery}
          </TextButton>
          <StepUpFeedback error={disable.error} errorCode={disable.errorCode} />
          <FormActions
            isPending={disable.isPending}
            variant="danger"
            submitLabel={text.disable}
            pendingLabel={text.checking}
          />
        </Form>
      </PageSection>
    </>
  )
}
