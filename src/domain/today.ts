/**
 * Which tasks belong on today's checklist, and the day's summary numbers.
 *
 * Carry-forward rule: an unfinished task with a planned date on or before
 * today appears on today's checklist. Nothing is rewritten — the original
 * planned date and deadline stay exactly as they were.
 */
import { daysBetween } from './dates';
import { sortTasks } from './sorting';
import type { Category, DateKey, Task } from './types';

/** Is this task completed on the given calendar day (in the app timezone)? */
export function completedOn(task: Task, day: DateKey, toDateKey: (iso: string) => DateKey): boolean {
  return task.completed && !!task.completedAt && toDateKey(task.completedAt) === day;
}

export function isOnTodayList(task: Task, today: DateKey, toDateKey: (iso: string) => DateKey): boolean {
  if (task.deletedAt) return false;
  if (task.completed) return completedOn(task, today, toDateKey);
  return task.plannedDate !== null && task.plannedDate <= today;
}

/** True if the task was planned for an earlier day and is still open. */
export function isCarriedOver(task: Task, today: DateKey): boolean {
  return !task.completed && task.plannedDate !== null && task.plannedDate < today;
}

export function isOverdue(task: Task, today: DateKey): boolean {
  return !task.completed && task.deadline !== null && daysBetween(today, task.deadline) < 0;
}

export interface TodaySummary {
  total: number;
  completed: number;
  remaining: number;
  overdue: number;
  /** 0–1 */
  progress: number;
}

export function summarise(todayTasks: Task[], today: DateKey): TodaySummary {
  const total = todayTasks.length;
  const completed = todayTasks.filter((t) => t.completed).length;
  const overdue = todayTasks.filter((t) => isOverdue(t, today)).length;
  return {
    total,
    completed,
    remaining: total - completed,
    overdue,
    progress: total === 0 ? 0 : completed / total,
  };
}

export function buildToday(
  allTasks: Task[],
  today: DateKey,
  toDateKey: (iso: string) => DateKey,
): { byCategory: Record<Category, Task[]>; summary: TodaySummary } {
  const list = allTasks.filter((t) => isOnTodayList(t, today, toDateKey));
  return {
    byCategory: {
      work: sortTasks(list.filter((t) => t.category === 'work'), today),
      personal: sortTasks(list.filter((t) => t.category === 'personal'), today),
    },
    summary: summarise(list, today),
  };
}
