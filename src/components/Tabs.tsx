import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { classNames } from '../utils/classNames.ts'

export type TabDefinition<T extends string> = {
  value: T
  label: string
  content: ReactNode
  invalid?: boolean
  group?: string
  icon?: ReactNode
}

type TabsProps<T extends string> = {
  label: string
  tabs: readonly TabDefinition<T>[]
  value: T
  stable?: boolean
  layout?: 'bar' | 'sidebar'
  onChange: (value: T) => void
}

const STEP_BY_KEY: Partial<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }

export function Tabs<T extends string>({ label, tabs, value, stable = false, layout = 'bar', onChange }: TabsProps<T>) {
  const idPrefix = useId()
  const listRef = useRef<HTMLDivElement>(null)
  const activeIndex = Math.max(
    tabs.findIndex((tab) => tab.value === value),
    0,
  )
  const active = tabs[activeIndex]
  const tabId = (tab: T) => `${idPrefix}-tab-${tab}`
  const panelId = (tab: T) => `${idPrefix}-panel-${tab}`
  const renderPanel = (tab: TabDefinition<T>) => {
    const isActive = tab.value === active.value
    return (
      <div
        key={tab.value}
        id={panelId(tab.value)}
        role="tabpanel"
        aria-labelledby={tabId(tab.value)}
        className="tabPanel"
        inert={!isActive}
      >
        {tab.content}
      </div>
    )
  }

  useEffect(() => {
    const list = listRef.current
    const tab = list?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (!list || !tab || list.scrollWidth <= list.clientWidth) return
    list.scrollLeft = tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2
  }, [active.value])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = STEP_BY_KEY[event.key]
    if (!step) return
    event.preventDefault()
    const next = tabs[(activeIndex + step + tabs.length) % tabs.length]
    onChange(next.value)
    listRef.current?.querySelector<HTMLElement>(`#${CSS.escape(tabId(next.value))}`)?.focus()
  }

  return (
    <div className={classNames('tabs', stable && 'tabs--stable', layout === 'sidebar' && 'tabs--sidebar')}>
      <div ref={listRef} className="tabList" role="tablist" aria-label={label} onKeyDown={handleKeyDown}>
        {tabs.map((tab, index) => {
          const isActive = tab.value === active.value
          const startsGroup = tab.group !== undefined && tab.group !== tabs[index - 1]?.group
          return [
            startsGroup && (
              <span key={`group-${tab.group}`} className="tabGroup" aria-hidden="true">
                {tab.group}
              </span>
            ),
            <button
              key={tab.value}
              id={tabId(tab.value)}
              type="button"
              role="tab"
              className={classNames('tab', isActive && 'active', tab.invalid && 'tab--invalid')}
              aria-selected={isActive}
              aria-controls={panelId(tab.value)}
              tabIndex={isActive ? 0 : -1}
              onClick={() => onChange(tab.value)}
            >
              {tab.icon && <span className="tabIcon">{tab.icon}</span>}
              {tab.label}
            </button>,
          ]
        })}
      </div>
      {stable ? <div className="tabPanels">{tabs.map(renderPanel)}</div> : renderPanel(active)}
    </div>
  )
}
