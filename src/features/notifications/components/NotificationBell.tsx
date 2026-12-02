import { Suspense, useState } from 'react'
import { BellIcon } from '../../../components/Icons.tsx'
import { useFeatures } from '../../../context/HostContext.ts'
import { useI18n } from '../../../i18n/index.ts'
import { placeBelowTrigger } from '../../../utils/popover.ts'
import { preloadableLazy } from '../../../utils/preloadableLazy.ts'
import { useAuth } from '../../authorization/index.ts'
import { useStorage } from '../../storage/index.ts'
import { useNotifications } from '../hooks/useNotifications.ts'

const POPOVER_ID = 'notificationMenu'
const MAX_BADGE = 99

const { Component: NotificationPanel, preload: preloadPanel } = preloadableLazy(
  async () => (await import('./NotificationPanel.tsx')).NotificationPanel,
)

export function NotificationBell() {
  const { notifications: isEnabled } = useFeatures()
  const { user } = useAuth()
  const { notifications: repository } = useStorage()
  if (!isEnabled || !user || !repository) return null
  return <ActiveBell repository={repository} />
}

function ActiveBell({ repository }: { repository: NonNullable<ReturnType<typeof useStorage>['notifications']> }) {
  const { m } = useI18n()
  const text = m.inbox
  const inbox = useNotifications(repository)
  const { unread } = inbox
  const [wasOpened, setWasOpened] = useState(false)

  return (
    <>
      <button
        type="button"
        className="iconLink notificationButton"
        popoverTarget={POPOVER_ID}
        aria-label={unread > 0 ? text.openUnread(unread) : text.open}
        title={text.open}
        onPointerEnter={preloadPanel}
        onFocus={preloadPanel}
      >
        <BellIcon size={20} />
        {unread > 0 && (
          <span className="notificationBadge" aria-hidden="true">
            {unread > MAX_BADGE ? `${MAX_BADGE}+` : unread}
          </span>
        )}
      </button>
      <div
        id={POPOVER_ID}
        popover="auto"
        className="notificationPopover surface"
        onBeforeToggle={(event) => {
          placeBelowTrigger(event)
          if (event.newState === 'open') setWasOpened(true)
        }}
      >
        {wasOpened && (
          <Suspense fallback={null}>
            <NotificationPanel {...inbox} />
          </Suspense>
        )}
      </div>
    </>
  )
}
