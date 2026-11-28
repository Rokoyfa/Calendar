import { describe, expect, it } from 'vitest'
import type { CalendarMenuItem } from '../components/CalendarMenu.tsx'
import { insertIntoGroup } from './menuItems.ts'

const item = (key: string, group?: string): CalendarMenuItem => ({
  key,
  group,
  label: key,
  icon: null,
  onSelect: () => {},
})

describe('insertIntoGroup', () => {
  it('puts the entry right after the first entry of its group', () => {
    const items = [item('settings'), item('calendar', 'Team'), item('members', 'Team')]
    expect(insertIntoGroup(items, item('plan', 'Team')).map(({ key }) => key)).toEqual([
      'settings',
      'calendar',
      'plan',
      'members',
    ])
  })

  it('starts the group at the end when it is missing', () => {
    expect(insertIntoGroup([item('settings')], item('plan', 'Team')).map(({ key }) => key)).toEqual([
      'settings',
      'plan',
    ])
  })
})
