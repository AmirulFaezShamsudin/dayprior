/**
 * Grouping for the Upcoming page.
 */
import { daysBetween } from './dates';
import { sortTasks } from './sorting';
import type { DateKey, Task } from './types';

export interface UpcomingGroups {
  tomorrow: Task[];
  nextSevenDays: Task[]; // planned 2–7 days from today
  later: Task[]; // planned more than 7 days from today
  someday: Task[]; // no planned date
  deadlines: Task[]; // open tasks with a deadline in the next 14 days, earliest first
}

export function groupUpcoming(tasks: Task[], today: DateKey): UpcomingGroups {
  const open = tasks.filter((t) => !t.deletedAt && !t.completed);
  const planned = (min: number, max: number) =>
    sortTasks(
      open.filter((t) => {
        if (t.plannedDate === null) return false;
        const d = daysBetween(today, t.plannedDate);
        return d >= min && d <= max;
      }),
      today,
    );

  const deadlines = open
    .filter((t) => t.deadline !== null && daysBetween(today, t.deadline) >= 0 && daysBetween(today, t.deadline) <= 14)
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!) || b.significance - a.significance);

  return {
    tomorrow: planned(1, 1),
    nextSevenDays: planned(2, 7),
    later: planned(8, Number.MAX_SAFE_INTEGER),
    someday: sortTasks(open.filter((t) => t.plannedDate === null), today),
    deadlines,
  };
}
