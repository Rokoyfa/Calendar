import { api, createUser, expect, openAs, showCalendar, test, type TestUser } from './helpers.ts'

type ListedCalendar = { id: string; name: string; teamId: string | null; role: string }
type Member = { userId: string; email: string; role: string }

const calendarsOf = async (user: TestUser) => (await api<ListedCalendar[]>(user, 'GET', '/calendars')).data

const membersOf = async (owner: TestUser, teamId: string) =>
  (await api<Member[]>(owner, 'GET', `/teams/${teamId}/members`)).data.map(({ email, role }) => ({ email, role }))

test('creates a team calendar with an invitation and manages its members', async ({ browser }) => {
  const anna = await createUser('Anna')
  const ben = await createUser('Ben')
  const page = await openAs(browser, anna)

  await page.goto('/calendars/new')
  await page.getByLabel('Name', { exact: true }).fill('Chor')
  await page.getByRole('button', { name: 'Weiter' }).click()
  await page.getByRole('button', { name: 'Weiter' }).click()
  await page.locator('input[name=inviteEmail]').fill(ben.email)
  await page.locator('select[name=inviteRole]').selectOption('viewer')
  await page.getByRole('button', { name: 'Hinzufügen' }).click()
  await expect(page.getByRole('button', { name: `${ben.email} entfernen` })).toBeVisible()
  await page.getByRole('button', { name: 'Weiter' }).click()
  await expect(page.getByText(ben.email)).toBeVisible()
  await page.getByRole('button', { name: 'Kalender erstellen' }).click()
  await expect.poll(async () => (await calendarsOf(anna)).map(({ name }) => name)).toContain('Chor')
  const calendar = (await calendarsOf(anna)).find(({ name }) => name === 'Chor')!

  const benPage = await openAs(browser, ben)
  await benPage.goto('/settings?tab=invitations')
  const invitation = benPage.locator('.calendarSettingCard', { hasText: 'Chor' })
  await expect(invitation).toContainText('Anna lädt dich ein')
  await invitation.getByRole('button', { name: 'Annehmen' }).click()
  await expect.poll(async () => (await calendarsOf(ben)).find(({ name }) => name === 'Chor')?.role).toBe('viewer')
  await benPage.goto('/')
  await showCalendar(benPage, 'Chor')
  await expect(benPage.getByRole('button', { name: 'Neuer Termin', exact: true })).toHaveCount(0)

  await page.goto(`/calendars/${calendar.id}/settings?tab=members`)
  await page.getByRole('combobox', { name: 'Rolle von Ben' }).selectOption('editor')
  await expect.poll(() => membersOf(anna, calendar.teamId!)).toContainEqual({ email: ben.email, role: 'editor' })
  await benPage.reload()
  await expect(benPage.getByRole('button', { name: 'Neuer Termin', exact: true })).toBeVisible()

  await page.locator('.memberRow', { hasText: ben.email }).getByRole('button', { name: 'Entfernen' }).click()
  const confirm = page.getByRole('dialog', { name: 'Mitglied entfernen?' })
  await expect(confirm).toContainText('Ben sieht „Chor“ danach nicht mehr.')
  await confirm.getByRole('button', { name: 'Entfernen' }).click()
  await expect(page.locator('.memberRow', { hasText: ben.email })).toHaveCount(0)
  await expect.poll(async () => (await calendarsOf(ben)).map(({ name }) => name)).not.toContain('Chor')
})

test('renames a team calendar and deletes it for everyone', async ({ browser }) => {
  const anna = await createUser('Anna')
  const { data } = await api<{ id: string }>(anna, 'POST', '/calendars', { name: 'Chor' })
  const page = await openAs(browser, anna)

  await page.goto(`/calendars/${data.id}/settings?tab=general`)
  const name = page.getByLabel('Name', { exact: true })
  await name.fill('Kammerchor')
  await page.getByRole('button', { name: 'Speichern', exact: true }).click()
  await expect.poll(async () => (await calendarsOf(anna)).map(({ name }) => name)).toContain('Kammerchor')

  await page.goto(`/calendars/${data.id}/settings?tab=danger`)
  await page.getByRole('button', { name: 'Team löschen' }).click()
  const confirm = page.getByRole('dialog', { name: 'Team löschen?' })
  await expect(confirm).toContainText('„Kammerchor“ wird mit allen Kalendern')
  await confirm.getByRole('button', { name: 'Endgültig löschen' }).click()
  await expect.poll(async () => (await calendarsOf(anna)).map(({ name }) => name)).not.toContain('Kammerchor')
  await expect(page).not.toHaveURL(/settings\?tab=danger/)
})
