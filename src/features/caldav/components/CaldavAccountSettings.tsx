import { Button } from '../../../components/Button.tsx'
import { EditToggle } from '../../../components/EditToggle.tsx'
import { Form } from '../../../components/Form.tsx'
import { PasswordField } from '../../../components/PasswordField.tsx'
import { ActionFeedback, ErrorMessage } from '../../../components/StatusMessage.tsx'
import { TextField, UrlField } from '../../../components/TextField.tsx'
import { useFeatures } from '../../../context/HostContext.ts'
import { useViewerTimeZone } from '../../../context/TimeZoneContext.ts'
import { useAsyncAction } from '../../../hooks/useAsyncAction.ts'
import { useForm } from '../../../hooks/useForm.ts'
import { useI18n } from '../../../i18n/index.ts'
import { isErrorCode } from '../../../utils/appError.ts'
import { CALENDAR_ACCOUNTS_SECTION } from '../../../config/routes.ts'
import {
  CALDAV_NAME_MAX_LENGTH,
  CALDAV_PASSWORD_MAX_LENGTH,
  CALDAV_URL_MAX_LENGTH,
  CALDAV_USERNAME_MAX_LENGTH,
  isServerUrl,
  MAX_CALDAV_ACCOUNTS,
  type CaldavAccount,
  type CaldavCalendar,
} from '../utils/caldav.ts'
import { OAUTH_CONNECTED, type OAuthProvider } from '../../../utils/oauth.ts'
import { useOAuthResult } from '../hooks/useOAuthResult.ts'
import { getEventColorAttributes } from '../../../domain/event.ts'
import { formatTimestamp } from '../../../utils/timestamp.ts'
import { NameColorForm } from '../../events/index.ts'
import { useCaldav } from '../hooks/useCaldav.ts'
import { ItemList } from '../../../components/ItemList.tsx'
import { FormActions } from '../../../components/FormActions.tsx'
import { AsyncSwitch } from '../../../components/AsyncSwitch.tsx'
import { ManagedListSection } from '../../../components/ManagedListSection.tsx'
import { ProviderLogo } from '../../../components/ProviderLogo.tsx'

type AddValues = { serverUrl: string; username: string; password: string; name: string }

const EMPTY: AddValues = { serverUrl: '', username: '', password: '', name: '' }

const hostOf = (value: string) => (isServerUrl(value) ? new URL(value.trim()).hostname : '')

function CaldavCalendarRow({ calendar }: { calendar: CaldavCalendar }) {
  const { m } = useI18n()
  const text = m.caldav.accounts
  const { updateCalendar } = useCaldav()

  return (
    <li className="caldavCalendar">
      <div className="caldavCalendarHeader">
        <span {...getEventColorAttributes(calendar.color, 'colorSwatch')} aria-hidden="true" />
        <span className="itemRowTitle">{calendar.name}</span>
        {calendar.readOnly && <span className="badge">{text.readOnly}</span>}
      </div>
      <AsyncSwitch
        label={text.show}
        checked={calendar.shown}
        onChange={(shown) => updateCalendar(calendar.id, { shown })}
      />
      <EditToggle editLabel={text.editCalendar}>
        {(close) => (
          <NameColorForm
            initialValues={{ name: calendar.name, color: calendar.color }}
            nameLabel={text.name}
            nameRequired={text.nameRequired}
            maxLength={CALDAV_NAME_MAX_LENGTH}
            onSubmit={async (values) => {
              await updateCalendar(calendar.id, values)
              close()
            }}
            onCancel={close}
          />
        )}
      </EditToggle>
    </li>
  )
}

function CaldavAccountForm({ account, onDone }: { account: CaldavAccount; onDone: () => void }) {
  const { m } = useI18n()
  const text = m.caldav.accounts
  const { update } = useCaldav()
  const edit = useForm({
    initialValues: { name: account.name, password: '' },
    validate: ({ name }) => (name.trim() ? {} : { name: text.nameRequired }),
    onSubmit: async ({ name, password }) => {
      await update(account.id, { name: name.trim(), ...(password ? { password } : {}) })
      onDone()
    },
  })

  return (
    <Form onSubmit={edit.handleSubmit}>
      <TextField
        label={text.name}
        name="name"
        maxLength={CALDAV_NAME_MAX_LENGTH}
        autoComplete="off"
        {...edit.bind('name')}
      />
      {account.provider === 'caldav' && (
        <>
          <PasswordField
            label={text.newPassword}
            name="password"
            autoComplete="new-password"
            maxLength={CALDAV_PASSWORD_MAX_LENGTH}
            {...edit.bind('password')}
          />
          <p className="formHint">{text.newPasswordHint}</p>
        </>
      )}
      <ActionFeedback error={edit.error} />
      <FormActions isPending={edit.isPending} onCancel={onDone} />
    </Form>
  )
}

function MeetingStatus({ account }: { account: CaldavAccount }) {
  const { m } = useI18n()
  const text = m.caldav.accounts.meetings
  const { meetingLinks } = useFeatures()
  const { connect } = useCaldav()
  const unlock = useAsyncAction((provider: OAuthProvider) =>
    connect(provider, { accountId: account.id, meetings: true }),
  )
  const { provider, meetings: status } = account

  if (!meetingLinks || provider === 'caldav' || status === null) return null

  return (
    <div className="caldavMeetings">
      <h3 className="formSubtitle">{text.title}</h3>
      {status === 'ready' && <p className="formHint">{text.ready}</p>}
      {status === 'unsupported' && <p className="formHint">{text.unsupported}</p>}
      {status === 'available' && (
        <>
          <p className="formHint">{text.available(m.events.meeting.services[provider])}</p>
          <div className="formActions">
            <Button
              variant="outline"
              isPending={unlock.isPending}
              pendingLabel={m.caldav.accounts.connecting}
              onClick={() => void unlock.run(provider)}
            >
              <ProviderLogo provider={provider} />
              {text.unlock}
            </Button>
          </div>
          <ErrorMessage message={unlock.error} />
        </>
      )}
    </div>
  )
}

function CaldavAccountCard({ account, onRemove }: { account: CaldavAccount; onRemove: () => void }) {
  const { m, locale } = useI18n()
  const text = m.caldav.accounts
  const timeZone = useViewerTimeZone()
  const { sync, connect } = useCaldav()
  const syncNow = useAsyncAction(() => sync(account.id))
  const reconnect = useAsyncAction((provider: OAuthProvider) => connect(provider, { accountId: account.id }))
  const syncError = account.syncError && isErrorCode(account.syncError) ? account.syncError : null
  const { provider } = account

  return (
    <li className="calendarSettingCard">
      <div className="calendarSettingHeader">
        <span className="itemRowMain">
          <span className="itemRowTitle">{account.name}</span>
          <span className="itemRowMeta">
            {account.username} · {provider === 'caldav' ? account.serverHost : text.providers[provider]}
          </span>
          <span className="itemRowMeta">
            {account.syncedAt ? text.synced(formatTimestamp(account.syncedAt, locale, timeZone)) : text.neverSynced}
          </span>
        </span>
      </div>
      <div className="calendarSettingBody">
        {syncError && <ErrorMessage message={m.errors[syncError]} />}
        <ErrorMessage message={syncNow.error ?? reconnect.error} />
        <h3 className="formSubtitle">{text.calendars}</h3>
        <ItemList items={account.calendars} empty={text.noCalendars} className="caldavCalendarList">
          {(calendar) => <CaldavCalendarRow key={calendar.id} calendar={calendar} />}
        </ItemList>
        <MeetingStatus account={account} />
        <EditToggle
          editLabel={text.edit}
          removeLabel={text.remove}
          onRemove={onRemove}
          before={
            <>
              <Button
                variant="outline"
                isPending={syncNow.isPending}
                pendingLabel={text.syncing}
                onClick={() => void syncNow.run()}
              >
                {text.sync}
              </Button>
              {provider !== 'caldav' && (
                <Button
                  variant="outline"
                  isPending={reconnect.isPending}
                  pendingLabel={text.connecting}
                  onClick={() => void reconnect.run(provider)}
                >
                  <ProviderLogo provider={provider} />
                  {text.reconnect}
                </Button>
              )}
            </>
          }
        >
          {(close) => <CaldavAccountForm account={account} onDone={close} />}
        </EditToggle>
      </div>
    </li>
  )
}

function OAuthConnect() {
  const { m } = useI18n()
  const text = m.caldav.accounts
  const { providers, connect } = useCaldav()
  const start = useAsyncAction(connect)

  if (providers.length === 0) return null

  return (
    <div className="oauthConnect">
      <h3 className="formSubtitle">{text.connectTitle}</h3>
      <p className="formHint">{text.connectHint}</p>
      <div className="formActions">
        {providers.map((provider) => (
          <Button key={provider} variant="outline" disabled={start.isPending} onClick={() => void start.run(provider)}>
            <ProviderLogo provider={provider} />
            {start.isPending ? text.connecting : text.connectWith[provider]}
          </Button>
        ))}
      </div>
      <ErrorMessage message={start.error} />
    </div>
  )
}

function OAuthResult() {
  const { m } = useI18n()
  const result = useOAuthResult()
  if (result === null) return null
  return result === OAUTH_CONNECTED ? (
    <ActionFeedback error={null} success={m.caldav.accounts.added} />
  ) : (
    <ErrorMessage message={m.errors[isErrorCode(result) ? result : 'oauthFailed']} />
  )
}

export function CaldavAccountSettings() {
  const { m } = useI18n()
  const text = m.caldav.accounts
  const { isAvailable, accounts, error, create, remove } = useCaldav()
  const add = useForm({
    initialValues: EMPTY,
    validate: ({ serverUrl, username, password }) => ({
      serverUrl: isServerUrl(serverUrl) ? undefined : text.serverUrlInvalid,
      username: username.trim() ? undefined : text.usernameRequired,
      password: password ? undefined : text.passwordRequired,
    }),
    onSubmit: async ({ serverUrl, username, password, name }) => {
      await create({
        serverUrl: serverUrl.trim(),
        username: username.trim(),
        password,
        name: name.trim() || hostOf(serverUrl),
      })
      add.reset()
    },
  })

  if (!isAvailable) return null

  return (
    <ManagedListSection
      texts={text}
      items={accounts}
      max={MAX_CALDAV_ACCOUNTS}
      error={error}
      onRemove={(item) => remove(item.id)}
      anchor={CALENDAR_ACCOUNTS_SECTION}
      notice={<OAuthResult />}
      addForm={
        <>
          <OAuthConnect />
          <Form onSubmit={add.handleSubmit}>
            <h3 className="formSubtitle">{text.addTitle}</h3>
            <UrlField
              label={text.serverUrl}
              name="serverUrl"
              autoComplete="url"
              maxLength={CALDAV_URL_MAX_LENGTH}
              {...add.bind('serverUrl')}
            />
            <p className="formHint">{text.serverUrlHint}</p>
            <TextField
              label={text.username}
              name="caldavUsername"
              autoComplete="off"
              spellCheck={false}
              maxLength={CALDAV_USERNAME_MAX_LENGTH}
              {...add.bind('username')}
            />
            <PasswordField
              label={text.password}
              name="caldavPassword"
              autoComplete="new-password"
              maxLength={CALDAV_PASSWORD_MAX_LENGTH}
              {...add.bind('password')}
            />
            <p className="formHint">{text.passwordHint}</p>
            <TextField
              label={text.name}
              name="name"
              autoComplete="off"
              placeholder={hostOf(add.values.serverUrl)}
              maxLength={CALDAV_NAME_MAX_LENGTH}
              {...add.bind('name')}
            />
            <ActionFeedback error={add.error} success={add.isSuccess && text.added} />
            <FormActions isPending={add.isPending} submitLabel={text.add} pendingLabel={text.adding} />
          </Form>
        </>
      }
    >
      {(item, askRemove) => <CaldavAccountCard key={item.id} account={item} onRemove={askRemove} />}
    </ManagedListSection>
  )
}
