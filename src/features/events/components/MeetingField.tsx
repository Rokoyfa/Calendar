import { SelectField } from '../../../components/SelectField.tsx'
import { Switch } from '../../../components/Switch.tsx'
import type { EventMeeting } from '../../../domain/event.ts'
import { useI18n } from '../../../i18n/index.ts'
import type { OAuthProvider } from '../../../utils/oauth.ts'
import { MeetingJoinLink } from './MeetingJoinLink.tsx'

export type MeetingAccount = { id: string; name: string; provider: OAuthProvider }

export type MeetingOptions = { accounts: readonly MeetingAccount[]; canUnlock: boolean }

type MeetingFieldProps = MeetingOptions & {
  value: EventMeeting | null | undefined
  saved: EventMeeting | null
  onChange: (meeting: EventMeeting | null) => void
}

export function MeetingField({ value, saved, accounts, canUnlock, onChange }: MeetingFieldProps) {
  const { m } = useI18n()
  const text = m.events.meeting
  const current = value ?? null

  if (accounts.length === 0 && !saved) return canUnlock ? <p className="formHint">{text.unlockHint}</p> : null

  const choose = (account: MeetingAccount): EventMeeting =>
    saved?.accountId === account.id ? saved : { provider: account.provider, accountId: account.id, joinUrl: '' }
  const isSaved = current !== null && current.accountId === saved?.accountId
  const canChoose = current !== null && accounts.length > 1 && accounts.some(({ id }) => id === current.accountId)

  return (
    <div className="meetingField">
      <Switch
        label={text.add}
        checked={current !== null}
        onChange={(checked) => onChange(checked ? (saved ?? choose(accounts[0])) : null)}
      />
      {canChoose && (
        <SelectField
          label={text.account}
          name="meetingAccount"
          value={current.accountId}
          options={accounts.map(({ id, name, provider }) => ({
            value: id,
            label: `${name} · ${text.services[provider]}`,
          }))}
          onChange={(id) => onChange(choose(accounts.find((account) => account.id === id)!))}
        />
      )}
      {isSaved && saved && <MeetingJoinLink meeting={saved} />}
      {current !== null && !isSaved && <p className="formHint">{text.created}</p>}
      {current === null && saved && <p className="formHint">{text.removed}</p>}
    </div>
  )
}
