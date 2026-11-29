# 32. Templates and daily overview

## Templates

Templates fill in a new event or task with one click.

- **Saving.** **Save as template** in the event or task dialog asks for a name (the title to start with) and stores the current values. An event template keeps title, duration, place, description, color, visibility, reminders and fixed categories such as Work; a task template keeps title, notes, effort, priority, fixed categories, the checklist and the due date counted in days from today. Dates, attendees, assignees and the categories of a calendar are never part of a template.
- **Using.** The quick entry in the grid and the dialogs for a new event or task show the templates as chips under **Templates**. A chip keeps the chosen start and applies the rest: the duration sets the end, an all-day template makes the entry all-day, a timed template on an all-day entry starts at 09:00. Empty fields of a template leave what was typed.
- **Managing.** Settings › **Templates** lists event and task templates with **Rename** and delete. Names are unique per kind regardless of case and accents; at most 50 templates per person.
- **Storage.** Locally in `calendar.templates.v1`, with a backend through `/templates` (tag "Templates" in `api/openapi.yaml`). `DataRepositories` has an optional `templates` repository; without it the chips, the button and the settings tab are hidden.

What your backend has to do for `/templates`:

- Templates belong to the signed-in user only. Other people's templates answer `404`.
- `kind` is `event` or `task` and cannot change. `name` has 1 to 60 characters, unique per user and kind without regard to case and accents (`409` with `templateExists`). At most 50 per user (`409` with `tooManyTemplates`).
- Check `content` like the fields of an event or task: an event's `durationMinutes` from 5 to 1440 or `null` when `allDay`, colors, visibility, fixed categories and up to 5 reminders; a task's `estimateMinutes` from 1 to 5999, priority, up to 50 checklist items of up to 200 characters and `dueInDays` from 0 to 365 or `null`.
- Delete a user's templates with the user and include them in the data export.

Turn the feature off with `features: { templates: false }` or `feature-templates="false"`.

## Daily overview

With the feature `dailyDigest`, Settings › Notifications › **Daily overview** sends a short overview of the day every morning: the day's events, overlaps and the open tasks the user is responsible for that are due by that day. The user picks the channel (**Off**, **As push notification**, **By email** or both, depending on what is available) and the time.

The calendar only stores the choice in the preferences: `dailyDigest` is `off` (default), `push`, `email` or `both`, `dailyDigestTime` is `HH:MM` (default `07:00`), both optional in `StoredPreferences`. Sending is up to the backend:

- **When.** Once per day at `dailyDigestTime` in the user's time zone: `timeZone`, or while that is `auto` the `detectedTimeZone` the calendar reports from the browser (never the server's own zone). Skip days without events and due tasks, and skip a day whose time lies more than two hours back (after a restart), instead of sending late.
- **What.** Events of the calendars in the user's personal view and events they are invited to and have not declined, without pending requests; overlapping pairs; open tasks due by that day where the user is responsible (the assignee, else the creator). Keep it short, at most 20 of each.
- **Where.** Push only to the user's subscriptions, email only to a verified address and only with `emailNotifications`. Link to `/?date=YYYY-MM-DD&view=day`; the calendar opens that day in the day view.

Turn the feature off with `features: { dailyDigest: false }` or `feature-daily-digest="false"`.

---

[← Previous](31-app-and-push-notifications.md) · [Contents](../../DEVELOPER_GUIDE.md) · [Next →](33-polls-and-time-statistics.md)
