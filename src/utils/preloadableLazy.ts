import { createElement, lazy, useState, type ComponentType } from 'react'
import { withLazyStyles } from './lazyStyles.ts'

export function preloadableLazy<Props extends object>(load: () => Promise<ComponentType<Props>>) {
  let loaded: ComponentType<Props> | null = null
  let pending: Promise<ComponentType<Props>> | null = null
  const preload = () =>
    (pending ??= withLazyStyles(load).then(
      (component) => (loaded = component),
      (error: unknown) => {
        pending = null
        throw error
      },
    ))
  const Lazy = lazy(async () => ({ default: await preload() }))
  function Preloadable(props: Props) {
    const [component] = useState<ComponentType<Props>>(() => loaded ?? Lazy)
    return createElement(component, props)
  }
  return { Component: Preloadable, preload: () => void preload().catch(() => undefined) }
}
