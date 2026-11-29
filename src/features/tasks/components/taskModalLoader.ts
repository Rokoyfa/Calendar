import { preloadableLazy } from '../../../utils/preloadableLazy.ts'

const taskModal = preloadableLazy(async () => (await import('./TaskModal.tsx')).TaskModal)

export const LazyTaskModal = taskModal.Component

export const preloadTaskModal = taskModal.preload
