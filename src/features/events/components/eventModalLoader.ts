import { preloadableLazy } from '../../../utils/preloadableLazy.ts'

const eventModal = preloadableLazy(async () => (await import('./EventModal.tsx')).EventModal)

export const LazyEventModal = eventModal.Component

export const preloadEventModal = eventModal.preload
