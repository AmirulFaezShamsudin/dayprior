/**
 * Priority calculation.
 *
 *   Priority Score = Urgency Score × Significance Score
 *
 * Deterministic and transparent: the same task on the same day always gets
 * the same score. Scores are never stored; they are calculated on display,
 * so they are always up to date.
 *
 * The weights and thresholds can be changed in Settings. The active values
 * live in `activeScoring` (set by the settings provider). Every function
 * also accepts an explicit config, which is what the tests use.
 */
import { daysBetween } from './dates';
import type { DateKey, Significance, Task } from './types';

export type PriorityLevel = 'critical' | 'high' | 'medium' | 'low';

export interface ScoringConfig {
  urgency: {
    overdue: number;
    today: number;
    tomorrow: number;
    days2to3: number;
    days4to7: number;
    later: number; // more than 7 days
    none: number; // no deadline
  };
  significance: Record<Significance, number>;
  /** Minimum score for each level. Below `medium` is Low. */
  thresholds: { critical: number; high: number; medium: number };
}

export const DEFAULT_SCORING: ScoringConfig = {
  urgency: { overdue: 6, today: 5, tomorrow: 4, days2to3: 3, days4to7: 2, later: 1, none: 1 },
  significance: { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5 },
  thresholds: { critical: 20, high: 12, medium: 6 },
};

let activeScoring: ScoringConfig = DEFAULT_SCORING;

/** Called by the settings provider when the user changes scoring. */
export function setActiveScoring(config: ScoringConfig): void {
  activeScoring = config;
}

export function getActiveScoring(): ScoringConfig {
  return activeScoring;
}

/** Returns an error message, or null if the config is usable. */
export function validateScoring(c: ScoringConfig): string | null {
  const nums = [...Object.values(c.urgency), ...Object.values(c.significance), ...Object.values(c.thresholds)];
  if (nums.some((n) => !Number.isFinite(n) || n < 0 || n > 100)) return 'Use numbers between 0 and 100.';
  const { critical, high, medium } = c.thresholds;
  if (!(critical > high && high > medium && medium >= 1)) {
    return 'Thresholds must go Critical > High > Medium ≥ 1.';
  }
  return null;
}

/** Urgency from calendar days remaining until the deadline. */
export function urgencyScore(deadline: DateKey | null, today: DateKey, config = activeScoring): number {
  const u = config.urgency;
  if (!deadline) return u.none;
  const days = daysBetween(today, deadline);
  if (days < 0) return u.overdue;
  if (days === 0) return u.today;
  if (days === 1) return u.tomorrow;
  if (days <= 3) return u.days2to3;
  if (days <= 7) return u.days4to7;
  return u.later;
}

export function significanceScore(s: Significance, config = activeScoring): number {
  return config.significance[s];
}

export function priorityScore(
  task: Pick<Task, 'deadline' | 'significance'>,
  today: DateKey,
  config = activeScoring,
): number {
  return urgencyScore(task.deadline, today, config) * significanceScore(task.significance, config);
}

export function classifyScore(score: number, config = activeScoring): PriorityLevel {
  const t = config.thresholds;
  if (score >= t.critical) return 'critical';
  if (score >= t.high) return 'high';
  if (score >= t.medium) return 'medium';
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
  significance: number;
  score: number;
  level: PriorityLevel;
}

export function getPriority(
  task: Pick<Task, 'deadline' | 'significance'>,
  today: DateKey,
  config = activeScoring,
): PriorityInfo {
  const urgency = urgencyScore(task.deadline, today, config);
  const significance = significanceScore(task.significance, config);
  const score = urgency * significance;
  return { urgency, significance, score, level: classifyScore(score, config) };
}
