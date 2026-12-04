import {
  addDays,
  api,
  createTeamCalendar,
  createUser,
  eventInput,
  expect,
  openAs,
  openEvent,
  showCalendar,
  showView,
  test,
  today,
  type TestUser,
} from './helpers.ts'

type Mail = { to: string; subject: string; text: string }
type Member = { email: string; absence: { until: string | null } | null }

const mailsTo = async (user: TestUser) =>
  (await api<Mail[]>(null, 'GET', '/dev/mails')).data.filter((mail) => mail.to === user.email)

test('sets an absence that blocks invitations in that time', async ({ browser }) => {
  const anna = await createUser('Anna')
  const ben = await createUser('Ben')
  const calendarId = await createTeamCalendar(anna, 'Verein', [ben])

  const benPage = await openAs(browser, ben)
  await benPage.getByRole('button', { name: 'Menü öffnen' }).click()
  await benPage.getByRole('dialog', { name: 'Menü' }).getByRole('link', { name: 'Abwesenheit' }).click()
  const section = benPage.locator('[data-section="absence"]')
  await expect(section.getByRole('button', { name: '1 Tag' })).toBeFocused()
  await section.getByRole('button', { name: '1 Woche' }).click()
  await section.getByRole('button', { name: 'Abwesend schalten' }).click()
  await expect(section).toContainText('Du bist abwesend bis einschließlich')
  await benPage.goto('/')
  const banner = benPage.getByRole('region', { name: 'Abwesenheit' })
  await expect(banner).toContainText('Du bist abwesend bis einschließlich')
  await benPage.getByRole('button', { name: 'Menü öffnen' }).click()
  await expect(benPage.getByRole('dialog', { name: 'Menü' }).getByRole('link', { name: /Abwesenheit/ })).toContainText(
    'aktiv',
  )
  await benPage.keyboard.press('Escape')

  const members = (await api<Member[]>(anna, 'GET', `/teams/${await teamIdOf(anna, calendarId)}/members`)).data
  expect(members.find((member) => member.email === ben.email)?.absence?.until).toBeTruthy()

  await api(anna, 'POST', '/events', eventInput(calendarId, { title: 'Sitzung' }))
  const page = await openAs(browser, anna)
  await showCalendar(page, 'Verein')
  await showView(page, 'Tag')
  const event = await openEvent(page, 'Sitzung')
  await event.getByRole('tab', { name: 'Teilnehmer' }).click()
  const option = event.locator(`select[name=addAttendee] option[value="${ben.email}"]`)
  await expect(option).toBeDisabled()
  await expect(option).toContainText('Abwesend bis')
  await expect(event.getByText('Zu dieser Zeit abwesend und nicht eingeladen: Ben')).toBeVisible()

  const invite = (date: string) =>
    api(anna, 'POST', '/events', {
      ...eventInput(calendarId, { title: 'Treffen', startDate: date, endDate: date }),
      attendees: [{ email: ben.email, name: 'Ben', status: 'needsAction' }],
    })
  expect(await invite(today())).toMatchObject({ status: 409, data: { code: 'attendeeAbsent' } })
  expect((await invite(addDays(today(), 10))).status).toBe(201)

  await banner.getByRole('button', { name: 'Abwesenheit beenden' }).click()
  await expect(banner).toHaveCount(0)
  expect((await api(ben, 'GET', '/absence')).status).toBe(204)
})

test('pauses team emails while away and sums them up afterwards', async ({ browser }) => {
  const anna = await createUser('Anna')
  const ben = await createUser('Ben')
  const calendarId = await createTeamCalendar(anna, 'Chor', [ben])
  const day = addDays(today(), 2)
  const created = await api<{ id: string; version: number }>(
    anna,
    'POST',
    '/events',
    eventInput(calendarId, {
      title: 'Probe',
      startDate: day,
      endDate: day,
      attendees: [{ email: ben.email, name: 'Ben', status: 'needsAction' }],
    }),
  )
  expect(created.status).toBe(201)
  expect((await api(ben, 'PUT', '/absence', { until: null })).status).toBe(200)

  const update = await api(anna, 'PUT', `/events/${created.data.id}`, {
    ...eventInput(calendarId, {
      title: 'Probe',
      startDate: day,
      endDate: day,
      start: '18:00',
      end: '19:00',
      attendees: [{ email: ben.email, name: 'Ben', status: 'needsAction' }],
    }),
  })
  expect(update.status).toBe(200)
  const notifications = (await api<{ unread: number }>(ben, 'GET', '/notifications')).data
  expect(notifications.unread).toBe(2)
  expect((await mailsTo(ben)).some((mail) => mail.subject.includes('wurde geändert'))).toBe(false)

  const page = await openAs(browser, ben)
  const banner = page.getByRole('region', { name: 'Abwesenheit' })
  await expect(banner).toContainText('Du bist abwesend, bis du es ausschaltest')
  await banner.getByRole('button', { name: 'Abwesenheit beenden' }).click()
  await expect(banner).toHaveCount(0)
  await expect
    .poll(async () => (await mailsTo(ben)).find((mail) => mail.subject === 'Willkommen zurück')?.text)
    .toContain('Während deiner Abwesenheit ist 1 Benachrichtigung')
})

const teamIdOf = async (user: TestUser, calendarId: string) =>
  (await api<{ id: string; teamId: string }[]>(user, 'GET', '/calendars')).data.find(({ id }) => id === calendarId)!
    .teamId
