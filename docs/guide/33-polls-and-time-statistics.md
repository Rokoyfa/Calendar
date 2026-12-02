# 33. Scheduling polls and time statistics

## Scheduling polls

With the feature `polls`, **Scheduling polls** in the calendar's group of the menu finds a time that suits several people, also people without an account.

- **Creating.** **New poll** asks for a title, the duration, a place, a description and 2 to 20 suggested times (date and start in the creator's time zone). **People who answer see the other answers** decides whether answers are visible to everyone or only to the creator. Only people who may create events in the calendar see the entry, and only with a backend.
- **Tabs.** An open poll has two tabs: **Results** with the number of answers, and **Invite**. A new poll opens on **Invite**.
- **Sharing.** **Invite** shows the link (`/poll/<token>` on the host page, built like the link of a booking page, see [Booking pages](27-booking-pages.md)) with **Copy link**, **Open** and **New link**, which makes the old link stop working; the answers stay. In a team calendar it lists the other members with **Invited** or **Answered**: **Invite all** sends the link to everyone not invited and not answered yet, **Invite selected** to the members ticked (also again). Below, the link goes by email to more addresses, up to 50 at once. The members come from `listMembers` of the calendar repository; invitations use the same `POST /polls/{pollId}/invite`, in parts of 50.
- **In the calendar.** Invited people with an account (a confirmed address) also get the notification **… asks when “…” suits you**. It opens the poll in a dialog in the calendar (`?poll=<pollId>`), where they answer with their account; the dialog loads the poll through `GET /polls/{pollId}/invitation`, so a new link does not break it.
- **Answering.** The link opens a page without sign-in. Each suggested time shows in the visitor's own time zone and gets **Yes**, **Maybe** or **No**; a name is required, an email address is optional and only visible to the creator. The browser keeps a token to change the answer later (`calendar.pollAnswers.v1`). Signed-in visitors answer with their account and can change their answer from any device.
- **Results.** The creator sees per time how many answered yes and maybe, who answered what, and **Most votes** on the best times (yes counts twice as much as maybe). Single answers can be removed.
- **Closing.** **Choose this time** ends the poll: the event is created in the poll's calendar, everyone who answered yes or maybe with an email address becomes an attendee and gets the usual invitation, and the others who gave an address or were invited by email get a message with the chosen time. Afterwards the poll cannot change and the link shows the chosen time.
- **Storage.** Only with a backend, through `/polls` and `/poll/{token}` (tag "Polls" in `api/openapi.yaml`). `DataRepositories` has an optional `polls` repository; without it the menu entry is hidden and the poll page says the poll does not exist.

What your backend has to do:

- Polls belong to the user who created them; others get `404` with `pollNotFound`. Creating needs `create_entry` in the calendar, at most 50 polls per user (`409` with `tooManyPolls`). Delete a user's polls with the user, and the polls in a team's calendars when the user leaves the team.
- Check the input: title 1 to 100 characters, description up to 1000, place up to 200, duration from 5 to 1440 minutes in steps of 5, a valid IANA time zone, 2 to 20 suggested times, each time only once. Changing the suggestions keeps the `id` of the ones sent with it and deletes the votes of removed ones.
- Treat the link as a secret: store it encrypted or only as a hash, compare it in constant time, never log it. Answers without a session are limited per client (`429` with `rateLimited`), at most 200 per poll (`409` with `tooManyPollResponses`). Store only a hash of the edit token. `GET /poll/{token}` never contains email addresses, and the names and votes of others only with `showResults`.
- With a session, one answer per account: a second one replaces the first. Use the account's name and only a confirmed email address.
- `GET /polls/{pollId}/invitation` only answers people whose confirmed address was invited, who answered with their account or who created the poll (`404` with `pollNotFound` for everyone else), with the current `token`. Inviting the confirmed address of an account in the tenant creates the notification `pollInvitation` with `poll: { id, title }`; it disappears with the poll.
- Sending the link by email needs a confirmed address of the creator (`403` with `emailNotVerified`), at most 100 invited addresses per poll (`409` with `tooManyPollInvitees`) and a limit per user and hour.
- After closing nothing about the poll changes any more (`409` with `pollClosed`). Remove closed polls after 90 days and open ones whose times all lie more than 30 days back.
- **Live updates.** With `liveUpdates`, send `{ "type": "poll.changed", "pollId" }` over the WebSocket to the creator, everyone who answered with their account and every confirmed account whose address was invited, after every answer and every change, new link, closing or deletion. The poll list and the answer dialog then reload. The public page without sign-in has no WebSocket and reloads the poll every 30 seconds while it is visible, and when it becomes visible again.
- Include the user's polls (without link and invited addresses) and the answers they gave while signed in in the data export.

Turn the feature off with `features: { polls: false }` or `feature-polls="false"`.

## Time statistics

With the feature `timeStats`, **Time statistics** in the calendar menu sums up the time of the events with a start and end in the calendars shown:

- **Period.** **Week**, **Month** or **Year**, with arrows to the previous and next period and **Today** to go back.
- **Totals.** The scheduled time, the number of events with a time, the time per busy day and the number of all-day events.
- **Breakdown.** By calendar (with more than one calendar shown), by category (fixed categories such as Work and the calendar's own categories) and by day, or by month for a year. Overlapping events count separately, and an event with several categories counts for each of them; events over midnight count on both days.
- **Tasks.** With `tasks`, the tasks done in the period with their estimated effort, and the time planned in task blocks.

Everything is calculated in the browser from the events the calendar loads anyway, so the feature works in local mode and needs no endpoint. Turn it off with `features: { timeStats: false }` or `feature-time-stats="false"`.

---

[← Previous](32-templates-and-daily-overview.md) · [Contents](../../DEVELOPER_GUIDE.md) · [Next →](34-privacy-and-data-retention.md)
