import type { CalendarMenuItem } from '../components/CalendarMenu.tsx'

export const insertIntoGroup = (items: readonly CalendarMenuItem[], item: CalendarMenuItem) => {
  const index = items.findIndex((entry) => entry.group === item.group)
  if (index === -1) return [...items, item]
  const afterFirst = index + 1
  return [...items.slice(0, afterFirst), item, ...items.slice(afterFirst)]
}
