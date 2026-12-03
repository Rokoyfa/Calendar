import type { Page } from '@playwright/test'

export const harness = (params: Record<string, string>) =>
  `/e2e/harness/features.html?${new URLSearchParams({ features: 'auth,registration', path: '/login', ...params })}`

export const legalNav = (page: Page) => page.getByRole('navigation', { name: 'Rechtliches' })
export const providerGroup = (page: Page) => legalNav(page).getByRole('group', { name: 'Dienstanbieter: Calverdo' })
