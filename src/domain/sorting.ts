/**
 * Task ordering within a category.
 *
 * Rules, applied in order until one separates the two tasks:
 *  1. Incomplete before completed.
 *  2. Pinned before unpinned (pinned tasks keep their pin order).
 *  3. Higher priority score first.
 *  4. Earlier deadline first (no deadline = latest possible).
 *  5. Higher significance first.
 *  6. Earlier creation time first.
 *
 * Completed tasks are ordered by completion time, most recent first.
 */
import { priorityScore } from './priority';
import type { DateKey, Task } from './types';

const NO_DEADLINE = '9999-12-31';

export function compareTasks(a: Task, b: Task, today: DateKey): number {
  // 1. Incomplete before completed
  if (a.completed !== b.completed) return a.completed ? 1 : -1;

  if (a.completed && b.completed) {
    return (b.completedAt ?? '').localeCompare(a.completedAt ?? '');
  }

  // 2. Pinned first, in the order they were pinned
  if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
  if (a.pinned && b.pinned) {
    const byPin = (a.pinnedAt ?? '').localeCompare(b.pinnedAt ?? '');
    if (byPin !== 0) return byPin;
  }

  // 3. Higher score first
  const scoreDiff = priorityScore(b, today) - priorityScore(a, today);
  if (scoreDiff !== 0) return scoreDiff;

  // 4. Earlier deadline first
  const byDeadline = (a.deadline ?? NO_DEADLINE).localeCompare(b.deadline ?? NO_DEADLINE);
  if (byDeadline !== 0) return byDeadline;

  // 5. Higher significance first
  if (a.significance !== b.significance) return b.significance - a.significance;

  // 6. Earlier creation first
  return a.createdAt.localeCompare(b.createdAt);
}

export function sortTasks(tasks: Task[], today: DateKey): Task[] {
  return [...tasks].sort((a, b) => compareTasks(a, b, today));
}
