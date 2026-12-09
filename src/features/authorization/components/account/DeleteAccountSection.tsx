import { useState } from 'react'
import { useI18n } from '../../../../i18n/index.ts'
import { Button } from '../../../../components/Button.tsx'
import { Form } from '../../../../components/Form.tsx'
import { Modal } from '../../../../components/Modal.tsx'
import { PageSection } from '../../../../components/PageSection.tsx'
import { useForm } from '../../../../hooks/useForm.ts'
import { useAuth } from '../../hooks/useAuth.ts'
import { useStepUp } from '../../hooks/useStepUp.ts'
import { StepUpFeedback } from '../security/StepUpFeedback.tsx'
import { StepUpPasswordField } from '../security/StepUpPasswordField.tsx'
import { FormActions } from '../../../../components/FormActions.tsx'

const EMPTY_DELETION = { password: '' }

function DeleteAccountModal({ onClose }: { onClose: () => void }) {
  const { m } = useI18n()
  const { deleteAccount } = useAuth()
  const stepUp = useStepUp()
  const { bind, handleSubmit, isPending, error, errorCode } = useForm({
    initialValues: EMPTY_DELETION,
    validate: ({ password }) => ({ password: stepUp.validate(password) }),
    onSubmit: ({ password }) => deleteAccount(stepUp.input(password)),
  })

  return (
    <Modal title={m.auth.account.deleteTitle} variant="danger" onClose={onClose}>
      <Form onSubmit={handleSubmit}>
        <p>
          {m.auth.account.deleteWarningBefore}
          <strong>{m.auth.account.deleteWarningStrong}</strong>
          {m.auth.account.deleteWarningAfter}
        </p>
        <StepUpPasswordField label={m.auth.account.deletePassword} {...bind('password')} data-autofocus />
        <StepUpFeedback error={error} errorCode={errorCode} />
        <FormActions
          isPending={isPending}
          onCancel={onClose}
          variant="danger"
          submitLabel={m.auth.account.deleteSubmit}
          pendingLabel={m.auth.account.deletePending}
        />
      </Form>
    </Modal>
  )
}

export function DeleteAccountSection() {
  const { m } = useI18n()
  const [isConfirming, setIsConfirming] = useState(false)

  return (
    <PageSection title={m.auth.account.deleteTitle} tone="danger" description={m.auth.account.deleteDescription}>
      <div className="formActions">
        <Button variant="danger" onClick={() => setIsConfirming(true)}>
          {m.auth.account.deleteOpen}
        </Button>
      </div>
      {isConfirming && <DeleteAccountModal onClose={() => setIsConfirming(false)} />}
    </PageSection>
  )
}
