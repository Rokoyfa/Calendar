import type { ReactNode } from 'react'
import { classNames } from '../utils/classNames.ts'

type PageSectionProps = {
  title: string
  description?: ReactNode
  aside?: ReactNode
  tone?: 'default' | 'danger'
  anchor?: string
  children: ReactNode
}

export function PageSection({ title, description, aside, tone = 'default', anchor, children }: PageSectionProps) {
  return (
    <section className={classNames('pageSection', tone === 'danger' && 'pageSection--danger')} data-section={anchor}>
      <div className="pageSectionIntro">
        <h2 className="pageSectionTitle">{title}</h2>
        {description && <p className="formHint">{description}</p>}
        {aside}
      </div>
      <div className="pageSectionBody">{children}</div>
    </section>
  )
}
