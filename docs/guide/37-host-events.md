# 37. Host events

Host events are events the host announces for all users of the calendar, for example a livestream, a sales launch or an online meeting (feature `hostEvents`). Nobody is invited and nobody has to answer: the events simply appear in everyone's calendar, like holidays.

**For users**

- Host events appear in the personal calendar view, not in team calendars, with their own color and the source **Events**. They can be opened and read, but not changed, moved or deleted.
- **Add to my calendar** in the preview and in the dialog (or <kbd>Ctrl</kbd>+<kbd>D</kbd>) opens a new event with the same content in an own calendar. Only this copy gets reminders; host events themselves never notify anyone. The same button works for subscribed calendars.
- They do not count as busy: free/busy, finding a common time, booking pages and the task planner ignore them.
- Changes of the host appear at once over the live connection, otherwise within 15 minutes.
- Under **Settings › General › Events** users turn them off for themselves (on by default). The section only appears when the backend offers host events.

**For the host**

Host events are managed in the host dashboard or over the host API with an API key. Keys are created in the dashboard, shown once, stored only as a hash and can be revoked at any time. A key may only manage host events; it gives no access to users or their data and is separate from the secret your server signs sign-in tokens with. Use it only on a server, never in a page.

| Request | Meaning |
| --- | --- |
| `GET /host/events` | All host events |
| `POST /host/events` | New event, optionally with your own `externalId` |
| `GET`, `PUT`, `DELETE /host/events/{id}` | Read, replace, delete |
| `PUT`, `DELETE /host/events/external/{externalId}` | Create or replace, delete by your own id |

Send the key as `Authorization: Bearer cvh_…`. An event has `title`, `startDate`, `start`, `endDate`, `end` (or `allDay`), `timeZone`, and optionally `location`, `description`, `links` and `color`. A repeating event has `recurrence` (the same object as for events, including `rule` and `dates`), `excludedDates` for cancelled occurrences and `overrides` for changed ones, each with the `originalDate` it replaces. With `externalId` a bot or your own site can send the same event again without creating it twice:

```bash
curl -X PUT https://api.calverdo.com/v3/host/events/external/drop-rtx-6090 \
  -H "Authorization: Bearer $CALVERDO_KEY" -H "Content-Type: application/json" \
  -d '{"title":"Drop RTX 6090","startDate":"2026-12-10","start":"10:00","end":"12:00","timeZone":"Europe/Berlin","links":[{"url":"https://shop.example/rtx","label":"Shop"}]}'
```

The public backend allows up to 1000 host events and 120 requests per minute and key. With your own backend, implement `GET /host-events` for the calendar (see the [REST contract](../../api/openapi.yaml)); how you fill it is up to you. Without the endpoint the calendar shows no host events and no settings section. Turn the feature off with `features: { hostEvents: false }`.

---

[← Previous](36-away-status.md) · [Contents](../../DEVELOPER_GUIDE.md) · [Next →](38-sign-in-with-google-and-microsoft.md)
