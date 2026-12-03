# @rokoyfa/calendar

An embeddable calendar for React apps and any other website. It runs in three ways:

- **In the browser only:** no backend, the data stays with the visitor
- **Against your own REST backend:** you keep the data, the contract is in [`api/openapi.yaml`](api/openapi.yaml)
- **Against a shared backend for several sites:** each site gets a tenant, see [Sign-in and tenants](docs/guide/07-sign-in-and-tenants.md)

## What it can do

**Calendar**

- Day, week, month, year and agenda views on desktop and phone
- Moving and resizing events with the mouse or by holding a finger on them
- A preview on click and a quick entry right in the grid
- Recurring and all-day events, time zones, reminders, locations, links and attachments
- Categories with a filter, public holidays for over 200 countries, search, undo and a trash
- Templates, printing, overlap warnings and keyboard shortcuts
- A short tour for new users

**Tasks and planning**

- Tasks with status, priority, due date, effort and checklist, shown in the calendar, as a list or as a board
- Placing a task's effort into the calendar by hand from the task strip
- Automatic planning of the effort into free time before the due date, keeping the legal working time rules of the chosen country, with a preview first
- Time statistics per calendar, category and day

**Working with others**

- Team calendars with roles, invitations, attendees, a chat per event, change history and notifications
- Live updates between all open windows
- Booking pages where others book a free time, confirmed by email
- Scheduling polls, finding a common time from the busy times of a team, and sharing the personal calendar with chosen people, who see busy time or the events you mark as visible
- Read-only mode and public links

**Sync and accounts**

- Two-way sync with other calendar apps over CalDAV, iCalendar import and export, subscription links and subscribed calendars
- The calendar's own accounts with email confirmation, two-factor sign-in and a list of signed-in devices, or sign-in through your page
- A daily overview by email, push notifications and installation as an app
- A data export and fixed retention periods for privacy

**For your page**

- English, German, French, Spanish, Italian, Dutch, Polish and Portuguese built in, more through your own texts
- Styles isolated in a Shadow DOM, built for WCAG 2.2 AA
- Your page can steer it (`goToDate()`, `setView()`, `openEvent()`, `createEvent()`) and match it to your design with CSS variables
- Every optional feature can be switched off, and your backend only needs the endpoints of the features that are on

## Quick start

**Any website**, React is bundled:

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/@rokoyfa/calendar@3/dist-lib/cdn/calendar-widget.js"></script>

<calendar-widget style="height: 700px"></calendar-widget>
```

**React 19:**

```bash
npm install @rokoyfa/calendar
```

```tsx
import { Calendar } from '@rokoyfa/calendar'

<Calendar style={{ height: 700 }} />
```

Give the calendar a height, it fills its box. No CSS import is needed.

## Configuring

Options are attributes on the web component and props on the React component:

```html
<calendar-widget locale="de-DE" theme="dark" initial-view="month" style="height: 600px"></calendar-widget>

<calendar-widget storage-mode="remote" feature-auth feature-chat="false" api-base-url="https://api.example.com"></calendar-widget>
```

```tsx
<Calendar
  storageMode="remote"
  apiBaseUrl="https://api.example.com"
  features={{ auth: true, chat: false }}
  views={['week', 'month']}
  legal={{ imprintUrl: 'https://example.com/imprint', privacyUrl: 'https://example.com/privacy' }}
  onEventCreate={(event) => console.log('created', event)}
/>
```

Or keep them in a JSON or YAML file:

```html
<calendar-widget config="/calendar.config.yaml" style="height: 700px"></calendar-widget>
```

```yaml
storageMode: remote
apiBaseUrl: https://api.example.com
locale: de-DE
views: [week, month]
features:
  auth: true
  chat: false
```

Commented example files with every option: [`demo/calendar.config.yaml`](demo/calendar.config.yaml) and [`demo/calendar.config.jsonc`](demo/calendar.config.jsonc).

**With a tenant** most settings come from the backend instead, and the calendar only starts once the host has stored its imprint and privacy policy there.

## Updating from 2.x

Version 3 changes three things for existing pages: a click on an event opens a preview and a click in the grid the quick entry, several new features are on by default and need endpoints of their own, and tenants need legal links and accepted terms. Details and how to keep the old behaviour are at the top of the [CHANGELOG](CHANGELOG.md).

## Documentation

| | |
| --- | --- |
| [Developer Guide](DEVELOPER_GUIDE.md) | One chapter per topic in [`docs/guide/`](docs/guide/01-embedding.md): embedding, all options and features, the configuration file, languages, sign-in and tenants, data adapters, exported types, what your backend has to provide, and one chapter per larger feature |
| [`api/openapi.yaml`](api/openapi.yaml) | The REST contract for your own backend (OpenAPI 3.1), also shipped as `@rokoyfa/calendar/openapi.yaml` |
| [`api/caldav.md`](api/caldav.md) | What a backend's CalDAV server has to support, for the `caldav` feature |
| [`schema/calendar-config.schema.json`](schema/calendar-config.schema.json) | JSON Schema for configuration files, also shipped as `@rokoyfa/calendar/config.schema.json` |
| [CHANGELOG.md](CHANGELOG.md) | Changes per version |
| [DEVELOPMENT.md](DEVELOPMENT.md) | Working on the calendar itself, chapters in [`docs/development/`](docs/development/01-quick-start.md): building, the test backend, the tests and internals (in German) |

**Demo:** [`demo/cdn.html`](demo/cdn.html) shows local mode with an event log, a dark German month view and a compact widget. Download it and open it in a browser, it loads the published package from jsDelivr.

## License

[MIT](LICENSE) © Rokoyfa
