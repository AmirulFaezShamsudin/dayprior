/**
 * Priority calculation.
 *
 *   Priority Score = Urgency Score × Significance Score
 *
 * Deterministic and transparent: the same task on the same day always gets
 * the same score. Scores are never stored; they are calculated on display,
 * so they are always up to date.
 */
import { daysBetween } from './dates';
import type { DateKey, Significance, Task } from './types';

export type PriorityLevel = 'critical' | 'high' | 'medium' | 'low';

/** Urgency from calendar days remaining until the deadline. */
export function urgencyScore(deadline: DateKey | null, today: DateKey): number {
  if (!deadline) return 1; // no deadline
  const days = daysBetween(today, deadline);
  if (days < 0) return 6; // overdue
  if (days === 0) return 5; // due today
  if (days === 1) return 4; // due tomorrow
  if (days <= 3) return 3; // 2–3 days
  if (days <= 7) return 2; // 4–7 days
  return 1; // more than 7 days
}

export function priorityScore(
  task: Pick<Task, 'deadline' | 'significance'>,
  today: DateKey,
): number {
  return urgencyScore(task.deadline, today) * task.significance;
}

export function classifyScore(score: number): PriorityLevel {
  if (score >= 20) return 'critical';
  if (score >= 12) return 'high';
  if (score >= 6) return 'medium';
  return 'low';
}

export const PRIORITY_LABELS: Record<PriorityLevel, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export interface PriorityInfo {
  urgency: number;
  significance: Significance;
  score: number;
  level: PriorityLevel;
}

export function getPriority(
  task: Pick<Task, 'deadline' | 'significance'>,
  today: DateKey,
): PriorityInfo {
  const urgency = urgencyScore(task.deadline, today);
  const score = urgency * task.significance;
  return { urgency, significance: task.significance, score, level: classifyScore(score) };
}
