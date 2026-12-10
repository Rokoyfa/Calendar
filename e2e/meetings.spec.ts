import type { Locator, Page } from '@playwright/test'
import { api, createUser, eventInput, expect, openAs, openEvent, PASSWORD, test, type TestUser } from './helpers.ts'

type Account = { id: string; provider: string; meetings: string | null; calendars: { id: string }[] }

type StoredEvent = {
  id: string
  title: string
  meeting: { provider: string; accountId: string; joinUrl: string } | null
}

const accountsSection = (page: Page) => page.locator('section[data-section="calendarAccounts"]')

const connect = async (page: Page, button: Locator | string) => {
  await page.goto('/settings?tab=connections')
  const target = typeof button === 'string' ? accountsSection(page).getByRole('button', { name: button }) : button
  await target.click()
  await page.getByRole('button', { name: 'Allow', exact: true }).click()
  await expect(page).toHaveURL(/\/settings\?tab=connections/)
  await expect(page).not.toHaveURL(/caldavOAuth=/)
}

const card = (page: Page, name: string) => accountsSection(page).locator('.calendarSettingCard', { hasText: name })

const unlock = async (page: Page, name: string) => {
  await page.goto('/settings?tab=connections')
  await connect(page, card(page, name).getByRole('button', { name: 'Online-Besprechungen freischalten' }))
  await expect(card(page, name)).toContainText('Online-Besprechungen können zu Terminen hinzugefügt werden.')
}

const storedEvent = async (user: TestUser, id: string) =>
  (await api<StoredEvent[]>(user, 'GET', `/events?seriesId=${id}`)).data.find((event) => event.id === id)!

const meetingsTab = async (page: Page) => {
  const dialog = await openEvent(page, 'Planung')
  await dialog.getByRole('tab', { name: 'Details' }).click()
  return dialog
}

const flip = async (toggle: Locator, checked: boolean) => {
  await toggle.focus()
  await toggle.press('Space')
  await expect(toggle).toBeChecked({ checked })
}

const deletedMeetings = async () => (await api<{ deleted: string[] }>(null, 'GET', '/dev/oauth/meetings')).data.deleted

const meetingIdOf = (joinUrl: string) => joinUrl.split('/').pop()!

const withTeamsMeeting = async (page: Page, user: TestUser) => {
  await connect(page, 'Mit Microsoft verbinden')
  await unlock(page, 'Outlook')
  const accounts = (await api<Account[]>(user, 'GET', '/caldav-accounts')).data
  const microsoft = accounts.find((account) => account.provider === 'microsoft')!
  const calendarId = (await api<{ id: string }[]>(user, 'GET', '/calendars')).data[0].id
  const created = await api<StoredEvent>(
    user,
    'POST',
    '/events',
    eventInput(calendarId, { title: 'Planung', meeting: { accountId: microsoft.id } }),
  )
  expect(created.status).toBe(201)
  expect(created.data.meeting).toMatchObject({ provider: 'microsoft', accountId: microsoft.id })
  return { microsoft, event: created.data, meetingId: meetingIdOf(created.data.meeting!.joinUrl) }
}

const save = (dialog: Locator) => dialog.getByRole('button', { name: 'Speichern', exact: true }).click()

test('adds an online meeting only when asked and removes it again', async ({ browser }) => {
  test.slow()
  const user = await createUser('Meike')
  const page = await openAs(browser, user)
  const calendarId = (await api<{ id: string }[]>(user, 'GET', '/calendars')).data[0].id
  const created = await api<StoredEvent>(user, 'POST', '/events', eventInput(calendarId, { title: 'Planung' }))
  expect(created.data.meeting).toBeNull()

  await connect(page, 'Mit Microsoft verbinden')
  await expect(card(page, 'Outlook')).toContainText('Erlaube, Microsoft Teams-Links für deine Termine zu erstellen.')
  await page.goto('/')
  let dialog = await meetingsTab(page)
  await expect(dialog).toContainText('Schalte Online-Besprechungen für dein Google- oder Microsoft-Konto')
  await expect(dialog.getByRole('switch', { name: 'Online-Besprechung hinzufügen' })).toHaveCount(0)
  await page.keyboard.press('Escape')

  await unlock(page, 'Outlook')
  await connect(page, 'Mit Google verbinden')
  const accounts = (await api<Account[]>(user, 'GET', '/caldav-accounts')).data
  const google = accounts.find((account) => account.provider === 'google')!
  const microsoft = accounts.find((account) => account.provider === 'microsoft')!
  expect(google.meetings).toBe('available')
  for (const calendar of google.calendars)
    await api(user, 'PATCH', `/caldav-calendars/${calendar.id}`, { shown: false })
  await unlock(page, 'Google')

  await page.goto('/')
  dialog = await meetingsTab(page)
  const toggle = dialog.getByRole('switch', { name: 'Online-Besprechung hinzufügen' })
  await expect(toggle).not.toBeChecked()
  await flip(toggle, true)
  await dialog.getByLabel('Konto für die Besprechung').selectOption(microsoft.id)
  await expect(dialog).toContainText('Der Link wird beim Speichern erstellt.')
  await save(dialog)
  await expect(dialog).toBeHidden()
  const teams = (await storedEvent(user, created.data.id)).meeting!
  expect(teams).toMatchObject({ provider: 'microsoft', accountId: microsoft.id })

  await expect(page.locator('.eventOpen[aria-label^="Planung,"]').first()).toHaveAttribute(
    'aria-label',
    /Online-Besprechung \(Microsoft Teams\)/,
  )
  await page.locator('.eventOpen[aria-label^="Planung,"]').first().click()
  await expect(page.locator('.eventPeek .meetingJoin')).toHaveAttribute('href', teams.joinUrl)
  await expect(page.locator('.eventPeek .meetingJoin')).toHaveText('An Microsoft Teams teilnehmen')
  await page.keyboard.press('Escape')

  dialog = await meetingsTab(page)
  await expect(dialog.getByRole('link', { name: 'An Microsoft Teams teilnehmen' })).toHaveAttribute(
    'href',
    teams.joinUrl,
  )
  await dialog.getByRole('tab', { name: 'Allgemein' }).click()
  await dialog.locator('input[name=title]').fill('Planung neu')
  await dialog.getByRole('tab', { name: 'Details' }).click()
  await dialog.getByLabel('Konto für die Besprechung').selectOption(google.id)
  await expect(dialog).toContainText('Der Link wird beim Speichern erstellt.')
  await save(dialog)
  await expect(dialog).toBeHidden()
  const meet = (await storedEvent(user, created.data.id)).meeting!
  expect(meet).toMatchObject({ provider: 'google', accountId: google.id })
  await expect.poll(deletedMeetings).toContain(meetingIdOf(teams.joinUrl))

  dialog = await openEvent(page, 'Planung neu')
  await dialog.getByRole('tab', { name: 'Details' }).click()
  await expect(dialog.getByRole('link', { name: 'An Google Meet teilnehmen' })).toHaveAttribute('href', meet.joinUrl)
  await flip(dialog.getByRole('switch', { name: 'Online-Besprechung hinzufügen' }), false)
  await expect(dialog).toContainText('Der Link wird beim Speichern entfernt.')
  await save(dialog)
  await expect(dialog).toBeHidden()
  expect((await storedEvent(user, created.data.id)).meeting).toBeNull()
  await expect(page.locator('.eventOpen[aria-label^="Planung neu,"]').first()).not.toHaveAttribute(
    'aria-label',
    /Online-Besprechung/,
  )
})

test('removing the account removes its online meetings', async ({ browser }) => {
  test.slow()
  const user = await createUser('Mats')
  const page = await openAs(browser, user)
  const { microsoft, event, meetingId } = await withTeamsMeeting(page, user)

  expect((await api(user, 'DELETE', `/caldav-accounts/${microsoft.id}`)).status).toBe(204)
  expect(await deletedMeetings()).toContain(meetingId)
  expect((await storedEvent(user, event.id)).meeting).toBeNull()
})

test('deleting the user removes the online meetings of the user', async ({ browser }) => {
  test.slow()
  const user = await createUser('Mira')
  const page = await openAs(browser, user)
  const { meetingId } = await withTeamsMeeting(page, user)

  expect((await api(user, 'DELETE', '/auth/me', { password: PASSWORD })).status).toBe(204)
  expect(await deletedMeetings()).toContain(meetingId)
})

test('turned off online meetings show no controls', async ({ browser }) => {
  test.slow()
  const user = await createUser('Malte')
  const page = await openAs(browser, user)
  await withTeamsMeeting(page, user)

  await page.goto(
    `/e2e/harness/features.html?features=auth,caldavAccounts&path=${encodeURIComponent('/settings?tab=connections')}`,
  )
  await expect(card(page, 'Outlook')).toBeVisible()
  await expect(card(page, 'Outlook').getByRole('heading', { name: 'Online-Besprechungen' })).toHaveCount(0)

  await page.goto('/e2e/harness/features.html?features=auth,caldavAccounts')
  const dialog = await meetingsTab(page)
  await expect(dialog.getByRole('switch', { name: 'Online-Besprechung hinzufügen' })).toHaveCount(0)
  await expect(dialog).not.toContainText('Online-Besprechung')
})
