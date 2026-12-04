# 34. Privacy and data retention

The calendar keeps only what its features need. This page lists what is stored where and when it is deleted, so you can describe it in your privacy policy. It is no legal advice: what your policy has to say depends on your page and your country.

## Who is responsible

- **Own backend or local mode.** You decide where the data goes and how long it stays. The component itself sends nothing anywhere else.
- **Public tenant service.** You stay responsible for the people who use the calendar on your page. The operator of the service stores and processes the data on your behalf, which in the EU usually needs a data processing agreement between you and the operator. Both legal notices are linked below the calendar's public pages (see below).

## Legal links

Set the links to your legal notice and privacy policy with the `legal` option (attributes `imprint-url` and `privacy-url`), in the configuration file or in the tenant settings:

```json
{ "legal": { "imprintUrl": "https://example.com/imprint", "privacyUrl": "https://example.com/privacy" } }
```

- **Where they show.** Below sign-in, registration, password reset, booking pages, polls, the answer page for invitations and the settings. In the calendar view they sit at the bottom of the menu (☰), below a line under **Legal**, so they are two clicks away from every screen without taking space in the calendar.
- **Only safe addresses.** Only `https://` addresses are used (`http://localhost` during development). Anything else is ignored.
- **Tenant settings win.** With `tenant` set, links from the tenant settings replace those of the page.
- **Required on the public tenant service.** A tenant is only available once its settings contain both links and an owner has accepted the current terms and the data processing agreement in the host dashboard. New versions are announced in advance and can be accepted before they apply; a tenant that has not accepted a version by then becomes unavailable until it does. Until then the service refuses every request for it with `tenantUnavailable`, and the calendar shows "This calendar is not available right now" instead of starting. Links set on the page do not count here: they have to be in the tenant settings, where the service can check them. Removing one of them later makes the tenant unavailable again right away.
- **At the forms.** Registration, the booking form and the answer form of a poll show a line with a link to the privacy policy right above the button, the operator's next to it on the public tenant service. Without a privacy link the line is left out.
- **In emails.** Every email of the public tenant service ends with who sent it and both pairs of links (see [Rules for the backend](10-backend.md#rules-for-the-backend)).
- **Operator links.** Whenever the calendar talks to a backend, it asks it for its operator (`GET /provider`). The public tenant service answers with its name and links; they appear next to yours, marked with the operator's name, and the page cannot hide or replace them. Your own backend answers `404` and nothing extra appears. When your links are the same pages as the operator's (for example because you are the operator), they appear only once. The public service also refuses requests without `tenant` (`tenantRequired`), so it cannot be used without the tenant settings.

## In the browser

- **Local mode.** Everything stays in the browser's `localStorage`, under keys starting with `calendar.`. Users can download it in the settings (see [Data export](20-data-export.md)); clearing the site data removes it.
- **Signed in.** The backend sets the sign-in cookie (`HttpOnly`, not readable by scripts). The browser keeps a few settings of the view, such as the last calendar and seen tips, in `localStorage`.
- **No tracking.** The component loads no fonts, scripts or images from other servers and sends no usage statistics. Connections to others only happen when a user acts: opening a place in a map service, subscribing to a calendar of another server (fetched by your backend), or turning on push messages (through the push service of the browser).

## Retention on the public tenant service

The public tenant service deletes on its own. The cleanup runs once a day, so an entry goes within a day after the time given:

| What | When it is deleted |
| --- | --- |
| Sign-in sessions (with device and address) | when they expire |
| Links from emails (confirm address, reset password) | 7 days after they expired |
| Failed sign-in attempts | after 30 days |
| Notifications in the bell | read ones after 30 days, unread ones after 90 days |
| Started but unconfirmed two-factor setup | after 1 day |
| Unconfirmed booking requests (name, email, note of the guest) | 1 day after the confirmation link expired |
| Bookings (name, email, note of the guest) | 30 days after the booked time, also when canceled. The event in the calendar stays until the user deletes it |
| Scheduling polls with all answers, also those of guests | 90 days after they were closed; open polls 30 days after their last proposed date, when nothing changed for 30 days |
| Unaccepted team invitations | 30 days after they expired, withdrawn ones right away |
| Unaccepted invitations to a shared personal calendar | 1 day after they expired |
| Change history of events | after 365 days |
| Deleted events in the trash | after 30 days (1 to 365 days in the tenant settings) |
| Records of sent reminders | after 60 days |
| Outgoing emails | once they are sent, after 7 days if they could not be sent |

What users create themselves (events, tasks, calendars, categories, templates) stays until they delete it or their account is deleted. Users delete their account in the settings; with sign-in through your page you delete it in the host dashboard (see [Sign-in and tenants](07-sign-in-and-tenants.md#public-tenant-service)). Both remove everything that belongs only to that account.

## Own backend

Your backend decides what it keeps. We recommend the same periods as above, so that the descriptions on this page and in the component's texts stay true. What the export has to contain is listed in [Rules for the backend](10-backend.md#rules-for-the-backend).

---

[← Previous](33-polls-and-time-statistics.md) · [Contents](../../DEVELOPER_GUIDE.md) · [Next →](35-second-time-zone.md)
