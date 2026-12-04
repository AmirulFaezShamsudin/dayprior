/**
 * Search, filters and sorting for the All Tasks page.
 */
import { daysBetween } from './dates';
import { classifyScore, priorityScore, type PriorityLevel } from './priority';
import { compareTasks } from './sorting';
import type { Category, DateKey, Task } from './types';

export type StatusFilter = 'open' | 'done' | 'all';
export type DeadlineFilter = 'any' | 'overdue' | 'today' | 'week' | 'later' | 'none';
export type SortMode = 'priority' | 'deadline' | 'newest' | 'title';

export interface TaskFilters {
  search: string;
  categories: Category[]; // empty = all
  levels: PriorityLevel[]; // empty = all
  status: StatusFilter;
  deadline: DeadlineFilter;
  sort: SortMode;
}

export const DEFAULT_FILTERS: TaskFilters = {
  search: '',
  categories: [],
  levels: [],
  status: 'open',
  deadline: 'any',
  sort: 'priority',
};

function matchesDeadline(task: Task, filter: DeadlineFilter, today: DateKey): boolean {
  if (filter === 'any') return true;
  if (filter === 'none') return task.deadline === null;
  if (task.deadline === null) return false;
  const d = daysBetween(today, task.deadline);
  switch (filter) {
    case 'overdue': return d < 0;
    case 'today': return d === 0;
    case 'week': return d >= 0 && d <= 7;
    case 'later': return d > 7;
  }
}

export function applyFilters(tasks: Task[], f: TaskFilters, today: DateKey): Task[] {
  const q = f.search.trim().toLowerCase();
  const result = tasks.filter((t) => {
    if (t.deletedAt) return false;
    if (f.status === 'open' && t.completed) return false;
    if (f.status === 'done' && !t.completed) return false;
    if (f.categories.length && !f.categories.includes(t.category)) return false;
    if (f.levels.length && !f.levels.includes(classifyScore(priorityScore(t, today)))) return false;
    if (!matchesDeadline(t, f.deadline, today)) return false;
    if (q) {
      const haystack = [t.title, t.notes ?? '', ...t.subtasks.map((s) => s.title)].join(' ').toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const byPriority = (a: Task, b: Task) => compareTasks(a, b, today);
  switch (f.sort) {
    case 'priority':
      return result.sort(byPriority);
    case 'deadline':
      return result.sort(
        (a, b) => (a.deadline ?? '9999-12-31').localeCompare(b.deadline ?? '9999-12-31') || byPriority(a, b),
      );
    case 'newest':
      return result.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    case 'title':
      return result.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));
  }
}
