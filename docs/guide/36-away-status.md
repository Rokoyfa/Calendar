# 36. Away status

A signed-in user who belongs to a team can mark themselves as away under Settings › **Notifications** › **Away**, with **1 day**, **1 week**, **Until a date** (the last day away, at most a year ahead) and **Until I turn it off**. **Away** in the calendar menu opens this section directly and is marked *active* while the user is away. The absence starts at once; it ends after the last day away in the user's time zone, or when the user ends it in the settings or in the banner that shows while they are away.

While a user is away:

- Team calendars send them no emails and no push notifications: invitations, changes and cancellations of events in team calendars, chat messages, answers to invitations, assigned tasks, polls of team calendars and team invitations.
- The bell still collects every notification, so they see everything when they open the calendar.
- Their own reminders, due tasks, planning conflicts, the daily overview and everything from the personal calendar keep coming.
- Members of their teams see **Away until …** in the member list and in the attendee picker of events. People who are away at the start of an event cannot be invited to it: they are greyed out, and **Invite all** leaves them out and names them below. The backend checks the same and answers `409` with `attendeeAbsent`. People who were invited before are kept.

When the absence ends, the backend sends one push notification and one email with the number of unread team notifications from that time, and nothing if there are none.

The feature needs a backend with teams (`/absence` and `absence` in the member list, see the [REST contract](../../api/openapi.yaml)). It is not available in local mode. Turn it off with `features: { absence: false }`; it is also off when `teams` is off.

---

[← Previous](35-second-time-zone.md) · [Contents](../../DEVELOPER_GUIDE.md) · [Next →](37-host-events.md)
