import { ExternalButtonLink } from '../../../components/Button.tsx'
import { VideoIcon } from '../../../components/Icons.tsx'
import type { EventMeeting } from '../../../domain/event.ts'
import { useI18n } from '../../../i18n/index.ts'

export function MeetingJoinLink({ meeting }: { meeting: EventMeeting }) {
  const { m } = useI18n()
  const text = m.events.meeting
  return (
    <ExternalButtonLink variant="outline" className="meetingJoin" href={meeting.joinUrl}>
      <VideoIcon size={16} />
      {text.join(text.services[meeting.provider])}
    </ExternalButtonLink>
  )
}
