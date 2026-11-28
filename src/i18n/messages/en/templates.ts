export const templates = {
  label: 'Templates',
  save: 'Save as template',
  name: 'Template name',
  saved: (name: string) => `Template “${name}” saved.`,
  eventHint:
    'Saved are title, duration, place, description, color, visibility, reminders and categories such as Work. Date and attendees are not part of the template.',
  taskHint:
    'Saved are title, notes, estimate, priority, checklist, categories such as Work and the due date counted from today.',
  section: {
    title: 'Templates',
    description:
      'Templates fill in a new event or task with one click. Create one in the event or task form with “Save as template”.',
    events: 'Event templates',
    tasks: 'Task templates',
    empty: 'No templates yet.',
    rename: 'Rename',
    nameLabel: 'Name of the template',
    remove: (name: string) => `Delete template “${name}”`,
  },
}
