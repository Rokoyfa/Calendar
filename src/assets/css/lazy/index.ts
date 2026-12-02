import type { LazyStyleName } from '../../../utils/lazyStyles.ts'
import auth from './auth.css?inline'
import buttons from './buttons.css?inline'
import calendar from './calendar.css?inline'
import calendars from './calendars.css?inline'
import chat from './chat.css?inline'
import events from './events.css?inline'
import forms from './forms.css?inline'
import layout from './layout.css?inline'
import modal from './modal.css?inline'
import tasks from './tasks.css?inline'

export const lazyStyles: Record<LazyStyleName, string> = {
  layout,
  buttons,
  forms,
  modal,
  calendar,
  events,
  tasks,
  chat,
  calendars,
  auth,
}
