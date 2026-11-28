import type { Ref } from 'react'
import { CloseButton } from '../../../components/RemoveButton.tsx'
import { ErrorMessage } from '../../../components/StatusMessage.tsx'
import { TextButton } from '../../../components/TextButton.tsx'
import { useI18n } from '../../../i18n/index.ts'
import { classNames } from '../../../utils/classNames.ts'
import { useTasksContext } from '../context/TasksContext.ts'
import type { Task } from '../types/task.ts'
import { useOpenTasks } from '../hooks/useOpenTasks.ts'
import { isTaskOverdue } from '../utils/task.ts'

type TaskTrayProps = {
  ref?: Ref<HTMLElement>
  placing: Task | null
  remaining: ReadonlyMap<string, number | null>
  isBusy: boolean
  onPick: (task: Task | null) => void
  onClose: () => void
}

export function TaskTray({ ref, placing, remaining, isBusy, onPick, onClose }: TaskTrayProps) {
  const { m, format } = useI18n()
  const text = m.tasks.tray
  const context = useTasksContext()
  const tasks = useOpenTasks()
  if (!context) return null

  return (
    <section ref={ref} className="taskTray" aria-label={text.title}>
      <div className="taskTrayHead">
        <h2 className="taskTrayTitle">{text.title}</h2>
        <p className="taskTrayHint" role="status">
          {placing ? text.placing(placing.title) : text.hint}
        </p>
        {placing && (
          <TextButton variant="subtle" onClick={() => onPick(null)}>
            {m.common.cancel}
          </TextButton>
        )}
        <CloseButton label={m.common.close} onClick={onClose} />
      </div>
      <ErrorMessage message={context.listError} />
      {tasks.length === 0 ? (
        <p className="emptyHint">{context.isListLoading ? m.common.loading : text.empty}</p>
      ) : (
        <ul className="taskTrayList">
          {tasks.map((task) => {
            const left = remaining.get(task.id) ?? null
            const isPlanned = left === 0
            return (
              <li key={task.id}>
                <button
                  type="button"
                  className={classNames(
                    'taskTrayItem',
                    `taskTrayItem--${task.priority}`,
                    isTaskOverdue(task, context.today) && 'isOverdue',
                  )}
                  data-tray-task={isPlanned || isBusy ? undefined : task.id}
                  disabled={isPlanned || isBusy}
                  aria-pressed={placing?.id === task.id}
                  onClick={() => onPick(placing?.id === task.id ? null : task)}
                >
                  <span className="taskTrayItemTitle">{task.title}</span>
                  <span className="taskTrayItemMeta">
                    {isPlanned ? (
                      <span>{text.planned}</span>
                    ) : (
                      left !== null && <span>{text.left(format.effort(left))}</span>
                    )}
                    {task.dueDate && <span>{text.due(format.shortDay(task.dueDate))}</span>}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
