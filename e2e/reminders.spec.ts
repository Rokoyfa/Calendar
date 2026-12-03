import { api, createUser, eventInput, expect, openAs, openEvent, test } from './helpers.ts'

type Mail = { to: string; subject: string }

const inBerlin = (time: number) => {
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Berlin',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(time)
  const [date, clock] = parts.split(' ')
  return { date, clock }
}

test('reminds of an event in the bell and by email', async ({ browser }) => {
  const user = await createUser('Anna')
  await api(user, 'PATCH', '/preferences', { timeZone: 'Europe/Berlin' })
  const start = inBerlin(Date.now() + 10 * 60_000)
  const end = inBerlin(Date.now() + 70 * 60_000)
  const { data: event } = await api<{ id: string }>(
    user,
    'POST',
    '/events',
    eventInput('personal', {
      title: 'Training',
      startDate: start.date,
      start: start.clock,
      endDate: end.date,
      end: end.clock,
    }),
  )
  const page = await openAs(browser, user)
  await page.goto('/settings?tab=notifications')
  const toggle = page.getByRole('switch', { name: 'Erinnerungen per E-Mail' })
  await expect(toggle).not.toBeChecked()
  await page.getByText('Erinnerungen per E-Mail', { exact: true }).click()
  await expect(toggle).toBeChecked()
  await expect
    .poll(async () => (await api<{ emailReminders: boolean }>(user, 'GET', '/preferences')).data.emailReminders)
    .toBe(true)

  await page.goto(`/?date=${start.date}&view=day`)
  const dialog = await openEvent(page, 'Training')
  await dialog.getByLabel('Erinnerung').selectOption('15')
  await dialog.getByRole('button', { name: 'Speichern', exact: true }).click()
  await expect
    .poll(async () => {
      const { data } = await api<{ id: string; reminders: number[] }[]>(
        user,
        'GET',
        `/events?from=${start.date}&to=${end.date}&calendarId=personal`,
      )
      return data.find(({ id }) => id === event.id)?.reminders
    })
    .toEqual([15])

  await api(null, 'POST', '/dev/event-reminders')
  const bell = page.locator('.notificationButton')
  await expect(bell.locator('.notificationBadge')).toHaveText('1')
  await bell.click()
  await expect(page.locator('.notificationItem', { hasText: 'Erinnerung: „Training“' })).toBeVisible()
  await expect
    .poll(async () =>
      (await api<Mail[]>(null, 'GET', '/dev/mails')).data.some(
        (mail) => mail.to === user.email && mail.subject.includes('Training'),
      ),
    )
    .toBe(true)

  await api(null, 'POST', '/dev/event-reminders')
  await expect(bell.locator('.notificationBadge')).toHaveText('1')
})
