/**
 * Morning Planning: what to review each morning.
 *
 *  - Carried over: open tasks planned for an earlier day (kept by default).
 *  - Due soon, not planned for today: open tasks with a deadline in the next
 *    7 days whose planned date is later or "Someday" (not added by default).
 */
import { daysBetween } from './dates';
import { sortTasks } from './sorting';
import type { DateKey, Task } from './types';

export function carriedOverTasks(tasks: Task[], today: DateKey): Task[] {
  return sortTasks(
    tasks.filter((t) => !t.deletedAt && !t.completed && t.plannedDate !== null && t.plannedDate < today),
    today,
  );
}

export function plannedForToday(tasks: Task[], today: DateKey): Task[] {
  return sortTasks(
    tasks.filter((t) => !t.deletedAt && !t.completed && t.plannedDate === today),
    today,
  );
}

export function dueSoonNotPlanned(tasks: Task[], today: DateKey, withinDays = 7): Task[] {
  return sortTasks(
    tasks.filter(
      (t) =>
        !t.deletedAt &&
        !t.completed &&
        t.deadline !== null &&
        daysBetween(today, t.deadline) <= withinDays &&
        (t.plannedDate === null || t.plannedDate > today),
    ),
    today,
  );
}

/** Result of the planning screen: which tasks go where. */
export interface PlanDecision {
  /** Task IDs to plan for today (only those not already on today's list are changed). */
  addToToday: string[];
  /** Carried-over task IDs moved off today, with their new planned date (null = Someday). */
  moveLater: { id: string; date: DateKey | null }[];
}
