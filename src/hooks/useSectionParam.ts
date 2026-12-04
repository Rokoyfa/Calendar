import { useEffect } from 'react'
import { useSearchParams } from 'react-router'
import { SECTION_PARAM } from '../config/routes.ts'
import { useRootElement } from '../context/RootElementContext.ts'

export function useSectionParam() {
  const root = useRootElement()
  const [searchParams] = useSearchParams()
  const section = searchParams.get(SECTION_PARAM)

  useEffect(() => {
    if (!section) return
    const target = root.querySelector<HTMLElement>(`[data-section="${CSS.escape(section)}"]`)
    if (!target) return
    target.scrollIntoView({ block: 'start' })
    target.querySelector<HTMLElement>('input, select, button')?.focus({ preventScroll: true })
  }, [root, section])
}
