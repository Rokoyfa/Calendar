export const LAZY_STYLE_NAMES = [
  'layout',
  'buttons',
  'forms',
  'modal',
  'calendar',
  'events',
  'tasks',
  'chat',
  'calendars',
  'auth',
] as const

export type LazyStyleName = (typeof LAZY_STYLE_NAMES)[number]

const sheets = new Map<LazyStyleName, CSSStyleSheet>()
let loading: Promise<void> | null = null

export const lazyStyleSheet = (name: LazyStyleName) => {
  let sheet = sheets.get(name)
  if (!sheet) {
    sheet = new CSSStyleSheet()
    sheets.set(name, sheet)
  }
  return sheet
}

export const loadLazyStyles = () =>
  (loading ??= import('../assets/css/lazy/index.ts').then(
    ({ lazyStyles }) => {
      for (const name of LAZY_STYLE_NAMES) lazyStyleSheet(name).replaceSync(lazyStyles[name])
    },
    (error: unknown) => {
      loading = null
      throw error
    },
  ))

export const withLazyStyles = async <Value>(load: () => Promise<Value>) =>
  (await Promise.all([load(), loadLazyStyles()]))[0]
