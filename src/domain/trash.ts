/**
 * Trash rules. Deleted tasks are kept for 30 days, then removed for good.
 */
import type { Task } from './types';

export const TRASH_DAYS = 30;

export function trashedTasks(tasks: Task[]): Task[] {
  return tasks
    .filter((t) => !!t.deletedAt)
    .sort((a, b) => b.deletedAt!.localeCompare(a.deletedAt!));
}

/** IDs of trashed tasks older than the retention period. */
export function expiredTrashIds(tasks: Task[], now = new Date(), days = TRASH_DAYS): string[] {
  const cutoff = now.getTime() - days * 86_400_000;
  return tasks.filter((t) => t.deletedAt && Date.parse(t.deletedAt) < cutoff).map((t) => t.id);
}

/** Whole days until a trashed task is removed permanently. */
export function daysLeftInTrash(task: Task, now = new Date(), days = TRASH_DAYS): number {
  if (!task.deletedAt) return days;
  const elapsed = (now.getTime() - Date.parse(task.deletedAt)) / 86_400_000;
  return Math.max(0, Math.ceil(days - elapsed));
}
