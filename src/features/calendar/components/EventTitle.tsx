import { useI18n } from '../../../i18n/index.ts'
import type { EventOccurrence } from '../../../domain/event.ts'
import { PaperclipIcon, RepeatIcon, TeamIcon, VideoIcon } from '../../../components/Icons.tsx'
import type { EventSource } from '../types/eventSource.ts'

type EventTitleProps = {
  event: EventOccurrence
  source?: EventSource
  withLocation?: boolean
}

export function EventTitle({ event, source, withLocation = false }: EventTitleProps) {
  const { m } = useI18n()
  return (
    <span className="eventName">
      {source && <TeamIcon size={11} />}
      {event.recurrence && <RepeatIcon size={11} />}
      {event.meeting && (
        <>
          <VideoIcon size={11} />
          <span className="visuallyHidden">
            {m.events.meeting.label(m.events.meeting.services[event.meeting.provider])}
          </span>
        </>
      )}
      {event.attachmentCount > 0 && (
        <>
          <PaperclipIcon size={11} />
          <span className="visuallyHidden">{m.events.attachments.count(event.attachmentCount)}</span>
        </>
      )}
      {event.title}
      {withLocation && event.location && <span className="eventNameLocation">{event.location}</span>}
    </span>
  )
}
