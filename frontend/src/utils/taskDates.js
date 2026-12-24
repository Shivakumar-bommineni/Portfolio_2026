/** A task is overdue from the day after its due date, until it is done. */
export const isOverdue = (task) => Boolean(task.due_date) && task.status !== 'done' && String(task.due_date).slice(0, 10) < new Date().toLocaleDateString('en-CA');
