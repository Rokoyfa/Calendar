import type { Locator, Page } from '@playwright/test'
import { api, createUser, eventInput, expect, openAs, showView, test, today, type TestUser } from './helpers.ts'

type ListedEvent = { title: string; startDate: string; start: string; end: string; taskId: string | null }
type ListedTask = {
  id: string
  dueDate: string | null
  dueTime: string | null
  seriesDate?: string | null
  seriesTime?: string | null
}

const createTask = async (
  user: TestUser,
  title: string,
  estimateMinutes: number | null,
  due: { dueDate: string | null; dueTime: string | null } = { dueDate: null, dueTime: null },
) => {
  const calendarId = (await api<{ id: string }[]>(user, 'GET', '/calendars')).data[0].id
  return (
    await api<{ id: string }>(user, 'POST', '/tasks', {
      calendarId,
      title,
      notes: '',
      ...due,
      estimateMinutes,
      status: 'open',
      priority: 'normal',
      categoryIds: [],
      builtinCategories: [],
      checklist: [],
      assigneeId: null,
      recurrence: null,
    })
  ).data.id
}

const eventsOf = async (user: TestUser) =>
  (await api<ListedEvent[]>(user, 'GET', '/events?from=2000-01-01&to=2100-01-01&calendarId=personal')).data

const centerOf = async (locator: Locator) => {
  const box = (await locator.boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

const drag = async (page: Page, from: Locator, to: Locator) => {
  await to.evaluate((element) => {
    const scroller = element.closest('.scrollArea')!
    const offset = element.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 200
    scroller.scrollTo({ top: scroller.scrollTop + offset, behavior: 'instant' })
  })
  const start = await centerOf(from)
  const end = await centerOf(to)
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(start.x + 20, start.y + 20, { steps: 4 })
  await page.mouse.move(end.x, end.y - 10, { steps: 12 })
}

test('places only the open effort of a task, by click and by drag', async ({ browser }) => {
  const user = await createUser('Pia')
  const report = await createTask(user, 'Bericht schreiben', 150)
  const slides = await createTask(user, 'Folien bauen', 300)
  const call = await createTask(user, 'Telefonieren', null)
  await api(
    user,
    'POST',
    '/events',
    eventInput('personal', { title: 'Folien bauen', start: '08:00', end: '12:00', taskId: slides }),
  )
  const page = await openAs(browser, user)
  await showView(page, 'Tag')
  await page.getByRole('button', { name: 'Menü öffnen' }).click()
  const group = page.locator('.drawerMenuGroup', { hasText: 'Aufgaben einplanen' })
  await expect(group.locator('.drawerMenuGroupTitle')).toContainText('Persönlich')
  await group.getByRole('button', { name: /Aufgaben einplanen/ }).click()
  const tray = page.getByRole('region', { name: 'Aufgaben einplanen' })
  await expect(tray).toBeVisible()

  const reportItem = tray.getByRole('button', { name: /Bericht schreiben/ })
  const slidesItem = tray.getByRole('button', { name: /Folien bauen/ })
  const callItem = tray.getByRole('button', { name: /Telefonieren/ })
  await expect(reportItem).toContainText('noch 2 Std., 30 Min.')
  await expect(slidesItem).toContainText('noch 1 Std.')
  await reportItem.click()
  await expect(reportItem).toHaveAttribute('aria-pressed', 'true')
  await expect(tray.getByRole('status')).toHaveText('Klick auf eine Uhrzeit für „Bericht schreiben“. Esc bricht ab.')
  await page.keyboard.press('Escape')
  await expect(reportItem).toHaveAttribute('aria-pressed', 'false')

  await reportItem.click()
  await page.locator('.slot[aria-label$="14:00"]').click()
  await expect(page.locator('.quickCreate')).toHaveCount(0)
  await expect(reportItem).toBeDisabled()
  await expect(reportItem).toContainText('Vollständig eingeplant')
  await expect
    .poll(async () => (await eventsOf(user)).find(({ taskId }) => taskId === report))
    .toMatchObject({ title: 'Bericht schreiben', startDate: today(), start: '14:00', end: '16:30' })

  await expect(slidesItem).toBeEnabled()
  await drag(page, slidesItem, page.locator('.slot[aria-label$="18:00"]'))
  await expect(page.locator('.eventPlanned')).toHaveCount(1)
  await page.mouse.up()
  await expect(slidesItem).toBeDisabled()
  await expect
    .poll(async () =>
      (await eventsOf(user)).filter(({ taskId }) => taskId === slides).map(({ start, end }) => [start, end]),
    )
    .toEqual([
      ['08:00', '12:00'],
      ['18:00', '19:00'],
    ])
  await expect(page.locator('.eventPlanned')).toHaveCount(0)

  await expect(callItem).toBeEnabled()
  await drag(page, callItem, page.locator('.slot[aria-label$="20:00"]'))
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect(page.locator('.eventPlanned')).toHaveCount(0)
  await drag(page, callItem, page.locator('.slot[aria-label$="20:00"]'))
  await page.mouse.up()
  await expect
    .poll(async () => (await eventsOf(user)).find(({ taskId }) => taskId === call))
    .toMatchObject({ start: '20:00', end: '21:00' })
  await expect(callItem).toBeEnabled()

  await page.keyboard.press('p')
  await expect(tray).toHaveCount(0)
})

test('moves the due date after asking when a block ends too late', async ({ browser }) => {
  const user = await createUser('Pia')
  const task = await createTask(user, 'Abgabe', 60, { dueDate: today(), dueTime: '10:00' })
  const page = await openAs(browser, user)
  await showView(page, 'Tag')
  await page.locator('.headerTitleButton').waitFor()
  await page.keyboard.press('p')
  const tray = page.getByRole('region', { name: 'Aufgaben einplanen' })
  await tray.getByRole('button', { name: /Abgabe/ }).click()
  await page.locator('.slot[aria-label$="11:00"]').click()
  const dialog = page.getByRole('dialog', { name: 'Fälligkeit verschieben?' })
  await expect(dialog).toContainText('„Abgabe“ ist bis')
  await expect(page.locator('.eventPlanned')).toHaveCount(1)
  await dialog.getByRole('button', { name: 'Abbrechen' }).click()
  await expect(page.locator('.eventPlanned')).toHaveCount(0)
  expect((await eventsOf(user)).filter(({ taskId }) => taskId === task)).toHaveLength(0)

  await tray.getByRole('button', { name: /Abgabe/ }).click()
  await page.locator('.slot[aria-label$="11:00"]').click()
  await dialog.getByRole('button', { name: 'Verschieben und einplanen' }).click()
  await expect(dialog).toHaveCount(0)
  await expect
    .poll(async () => (await eventsOf(user)).find(({ taskId }) => taskId === task))
    .toMatchObject({ start: '11:00', end: '12:00' })
  const calendarId = (await api<{ id: string }[]>(user, 'GET', '/calendars')).data[0].id
  expect(
    (await api<ListedTask[]>(user, 'GET', `/tasks?calendarId=${calendarId}`)).data.find(({ id }) => id === task),
  ).toMatchObject({ dueDate: today(), dueTime: '12:00' })
})

test('keeps placing the rest of a big task in local mode', async ({ page }) => {
  await page.goto('/e2e/harness/features.html?features=shortcuts,tasks&storage=local')
  const timestamp = new Date().toISOString()
  await page.evaluate(
    (createdAt) =>
      localStorage.setItem(
        'calendar.tasks.v1',
        JSON.stringify([
          {
            id: 'big',
            calendarId: 'personal',
            title: 'Großprojekt',
            estimateMinutes: 600,
            createdAt,
            updatedAt: createdAt,
          },
        ]),
      ),
    timestamp,
  )
  await page.reload()
  await showView(page, 'Tag')
  await page.locator('.headerTitleButton').waitFor()
  await page.keyboard.press('p')
  const tray = page.getByRole('region', { name: 'Aufgaben einplanen' })
  const item = tray.getByRole('button', { name: /Großprojekt/ })
  await expect(item).toContainText('noch 10 Std.')
  await item.click()
  await page.locator('.slot[aria-label$="08:00"]').click()
  await expect(item).toContainText('noch 6 Std.')
  await expect(item).toBeEnabled()
  await item.click()
  await page.locator('.slot[aria-label$="13:00"]').click()
  await expect(item).toContainText('noch 2 Std.')
  await expect(item).toBeEnabled()
  await expect(page.locator('.eventOpen[aria-label^="Großprojekt,"]')).toHaveCount(2)
})

test('moves only one occurrence of a repeating task', async ({ browser }) => {
  const user = await createUser('Pia')
  const calendarId = (await api<{ id: string }[]>(user, 'GET', '/calendars')).data[0].id
  const weekday = (new Date(`${today()}T12:00:00Z`).getUTCDay() + 6) % 7
  const created = await api<{ id: string }>(user, 'POST', '/tasks', {
    calendarId,
    title: 'Wochenbericht',
    notes: '',
    dueDate: today(),
    dueTime: '10:00',
    estimateMinutes: 60,
    status: 'open',
    priority: 'normal',
    categoryIds: [],
    builtinCategories: [],
    checklist: [],
    assigneeId: null,
    recurrence: {
      frequency: 'weekly',
      interval: 1,
      weekdays: [weekday],
      monthlyMode: 'dayOfMonth',
      until: null,
      count: null,
      rule: null,
      dates: [],
    },
  })
  const page = await openAs(browser, user)
  await showView(page, 'Tag')
  await page.locator('.headerTitleButton').waitFor()
  await page.keyboard.press('p')
  await page
    .getByRole('region', { name: 'Aufgaben einplanen' })
    .getByRole('button', { name: /Wochenbericht/ })
    .click()
  await page.locator('.slot[aria-label$="11:00"]').click()
  await page.getByRole('button', { name: 'Verschieben und einplanen' }).click()
  const tasksOf = async () => (await api<ListedTask[]>(user, 'GET', `/tasks?calendarId=${calendarId}`)).data
  await expect
    .poll(async () => (await tasksOf()).find(({ id }) => id === created.data.id))
    .toMatchObject({ dueDate: today(), dueTime: '12:00', seriesDate: today(), seriesTime: '10:00' })
  await api(user, 'POST', `/tasks/${created.data.id}/status`, { status: 'done' })
  const next = (await tasksOf()).find(({ id }) => id !== created.data.id)
  const [year, month, day] = today().split('-').map(Number)
  expect(next).toMatchObject({
    dueDate: new Date(Date.UTC(year, month - 1, day + 7)).toISOString().slice(0, 10),
    dueTime: '10:00',
    seriesDate: null,
  })
})
