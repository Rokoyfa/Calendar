import { useMemo } from 'react'
import { useTasksContext } from '../context/TasksContext.ts'
import { isTaskDone, sortTasks } from '../utils/task.ts'

const MAX_OPEN_TASKS = 100

export const useOpenTasks = () => {
  const list = useTasksContext()?.list
  return useMemo(() => sortTasks((list ?? []).filter((task) => !isTaskDone(task))).slice(0, MAX_OPEN_TASKS), [list])
}
