import { lazy, type ComponentType } from 'react'
import { withLazyStyles } from './lazyStyles.ts'

export const lazyComponent = <Props extends object>(load: () => Promise<ComponentType<Props>>) =>
  lazy(async () => ({ default: await withLazyStyles(load) }))
