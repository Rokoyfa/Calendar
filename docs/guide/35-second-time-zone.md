# 35. Second time zone

Under Settings › **Appearance** › **Second time zone** a user can add a second column of times to the day and week views, for example to plan with people in another country. It is off by default. When it is on, the user picks any IANA time zone; the column sits left of the user's own times and shows the city and the UTC offset in its header, for example `New York` and `UTC−5`. Each row shows what time it is in that zone at the start of the row, with minutes for zones that are not a whole number of hours apart. The offsets follow daylight saving time of the shown date (today in the shown week, otherwise its first day).

The column only shows times. Events, the grid, new events and everything the backend schedules stay in the user's own time zone. On narrow screens (at most 600 pixels wide) the column is hidden.

The setting is part of the preferences (`showSecondTimeZone`, `secondTimeZone`), so it is stored in the browser in local mode and by your backend otherwise. A backend that does not know the two fields leaves them out, and the column stays off. Turn it off together with the other time zone options with `features: { timeZones: false }`.

---

[← Previous](34-privacy-and-data-retention.md) · [Contents](../../DEVELOPER_GUIDE.md) · [Next →](36-away-status.md)
