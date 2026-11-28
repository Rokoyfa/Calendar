import {
  api,
  createUser,
  eventInput,
  expect,
  openAs,
  openEvent,
  showView,
  test,
  today,
  type TestUser,
} from './helpers.ts'

type ListedTemplate = { id: string; kind: string; name: string; content: Record<string, unknown> }
type ListedEvent = { title: string; start: string; end: string; location: string; reminders: number[] }
type ListedTask = { title: string; dueDate: string | null; priority: string; checklist: { title: string }[] }

const templatesOf = async (user: TestUser) => (await api<ListedTemplate[]>(user, 'GET', '/templates')).data

const eventsOf = async (user: TestUser) =>
  (await api<ListedEvent[]>(user, 'GET', '/events?from=2000-01-01&to=2100-01-01&calendarId=personal')).data

const addDays = (date: string, days: number) => {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)
}

test('saves an event as template and fills a quick entry with it', async ({ browser }) => {
  const user = await createUser('Vera')
  await api(
    user,
    'POST',
    '/events',
    eventInput('personal', { title: 'Jour fixe', location: 'Raum 2', start: '10:00', end: '11:30', reminders: [10] }),
  )
  const page = await openAs(browser, user)
  await showView(page, 'Tag')
  const editor = await openEvent(page, 'Jour fixe')
  await editor.getByRole('button', { name: 'Als Vorlage speichern' }).click()
  const naming = page.locator('dialog[open]', { has: page.getByRole('heading', { name: 'Als Vorlage speichern' }) })
  await expect(naming.getByLabel('Name der Vorlage')).toHaveValue('Jour fixe')
  await naming.getByLabel('Name der Vorlage').fill('Team')
  await naming.getByRole('button', { name: 'Speichern', exact: true }).click()
  await expect(naming).toHaveCount(0)
  await expect(editor.getByRole('status')).toHaveText('Vorlage „Team“ gespeichert.')
  await expect.poll(async () => (await templatesOf(user)).map(({ name }) => name)).toEqual(['Team'])

  await editor.getByRole('button', { name: 'Als Vorlage speichern' }).click()
  await naming.getByLabel('Name der Vorlage').fill('team')
  await naming.getByRole('button', { name: 'Speichern', exact: true }).click()
  await expect(naming.getByRole('alert')).toHaveText('Eine Vorlage mit diesem Namen gibt es schon.')
  await naming.getByRole('button', { name: 'Abbrechen' }).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog[open]')).toHaveCount(0)

  await page.locator('.slot[aria-label$="14:00"]').click()
  const quick = page.locator('.quickCreate')
  await quick.getByRole('button', { name: 'Team' }).click()
  await expect(quick.locator('.quickCreateTitle')).toHaveValue('Jour fixe')
  await expect(quick.locator('.quickCreateWhen')).toContainText('14:00')
  await expect(quick.locator('.quickCreateWhen')).toContainText('15:30')
  await quick.getByRole('button', { name: 'Speichern', exact: true }).click()
  await expect(quick).toHaveCount(0)
  await expect
    .poll(async () => (await eventsOf(user)).find(({ start }) => start === '14:00'))
    .toMatchObject({ title: 'Jour fixe', end: '15:30', location: 'Raum 2', reminders: [10] })
})

test('fills a new task from a template and manages templates in the settings', async ({ browser }) => {
  const user = await createUser('Theo')
  await api(user, 'POST', '/templates', {
    kind: 'task',
    name: 'Monatsabschluss',
    content: { title: 'Abschluss machen', priority: 'high', checklist: ['Belege', 'Bank'], dueInDays: 3 },
  })
  const page = await openAs(browser, user)
  await showView(page, 'Aufgaben')
  await page.getByRole('button', { name: 'Erstellen' }).click()
  const dialog = page.locator('dialog[open]')
  await dialog.getByRole('button', { name: 'Monatsabschluss' }).click()
  await expect(dialog.locator('input[name=title]')).toHaveValue('Abschluss machen')
  await expect(dialog.getByLabel('Priorität')).toHaveValue('high')
  await expect(dialog.locator('input[name=dueDate]')).toHaveValue(addDays(today(), 3))
  await expect(dialog.getByRole('tab', { name: 'Checkliste (2)' })).toBeVisible()
  await dialog.getByRole('button', { name: 'Speichern', exact: true }).click()
  await expect(dialog).toHaveCount(0)
  const calendarId = (await api<{ id: string }[]>(user, 'GET', '/calendars')).data[0].id
  await expect
    .poll(async () => (await api<ListedTask[]>(user, 'GET', `/tasks?calendarId=${calendarId}`)).data)
    .toMatchObject([
      {
        title: 'Abschluss machen',
        priority: 'high',
        dueDate: addDays(today(), 3),
        checklist: [{ title: 'Belege' }, { title: 'Bank' }],
      },
    ])

  await page.goto('/settings?tab=templates')
  await expect(page.getByRole('heading', { name: 'Aufgabenvorlagen' })).toBeVisible()
  await page.getByRole('button', { name: 'Umbenennen' }).click()
  await page.getByLabel('Name der Vorlage').fill('Abschluss')
  await page.getByRole('button', { name: 'Speichern', exact: true }).click()
  await expect(page.locator('.itemRowMain')).toHaveText('Abschluss')
  await page.getByRole('button', { name: 'Vorlage „Abschluss“ löschen' }).click()
  await expect(page.getByText('Noch keine Vorlagen.')).toHaveCount(2)
  await expect.poll(() => templatesOf(user)).toEqual([])
})
