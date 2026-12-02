import { useState } from 'react'
import { Button } from '../../../components/Button.tsx'
import { useI18n } from '../../../i18n/index.ts'
import { LazyCalendarSwitcherModal as CalendarSwitcherModal } from './LazyCalendarSwitcherModal.tsx'

export function CalendarSwitcher() {
  const { m } = useI18n()
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <Button variant="outline" block onClick={() => setIsOpen(true)}>
        {m.calendars.switcher.open}
      </Button>
      {isOpen && <CalendarSwitcherModal onClose={() => setIsOpen(false)} />}
    </>
  )
}
