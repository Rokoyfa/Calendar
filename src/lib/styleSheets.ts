import auth from '../assets/css/auth.css?inline'
import base from '../assets/css/base.css?inline'
import buttons from '../assets/css/buttons.css?inline'
import calendar from '../assets/css/calendar.css?inline'
import calendars from '../assets/css/calendars.css?inline'
import chat from '../assets/css/chat.css?inline'
import colors from '../assets/css/colors.css?inline'
import events from '../assets/css/events.css?inline'
import forms from '../assets/css/forms.css?inline'
import layout from '../assets/css/layout.css?inline'
import modal from '../assets/css/modal.css?inline'
import tasks from '../assets/css/tasks.css?inline'
import utilities from '../assets/css/utilities.css?inline'
import variables from '../assets/css/variables.css?inline'
import { lazyStyleSheet, type LazyStyleName } from '../utils/lazyStyles.ts'

const STYLES: readonly (readonly [css: string, lazy?: LazyStyleName])[] = [
  [variables],
  [base],
  [layout, 'layout'],
  [buttons, 'buttons'],
  [forms, 'forms'],
  [modal, 'modal'],
  [calendar, 'calendar'],
  [events, 'events'],
  [tasks, 'tasks'],
  [chat, 'chat'],
  [calendars, 'calendars'],
  [auth, 'auth'],
  [colors],
  [utilities],
]

let sheets: CSSStyleSheet[] | null = null

const toSheet = (css: string) => {
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(css)
  return sheet
}

export const getStyleSheets = () =>
  (sheets ??= STYLES.flatMap(([css, lazy]) => (lazy ? [toSheet(css), lazyStyleSheet(lazy)] : [toSheet(css)])))
