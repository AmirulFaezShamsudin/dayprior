/**
 * Core data types for DayPrior.
 *
 * Dates that represent a calendar day (planned date, deadline) are stored as
 * plain "YYYY-MM-DD" strings, interpreted in the app's timezone. This avoids
 * timezone bugs: a deadline of "2026-12-05" means 5 December, full stop.
 *
 * Timestamps (createdAt, completedAt, ...) are full ISO strings in UTC.
 */

export type Category = 'work' | 'personal';
export type Significance = 1 | 2 | 3 | 4 | 5;

/** A calendar date, "YYYY-MM-DD", in the app's timezone. */
export type DateKey = string;

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Task {
  id: string; // UUID
  title: string;
  category: Category;
  significance: Significance;
  /** The day you intend to work on it. null = "Someday". */
  plannedDate: DateKey | null;
  /** First planned date. Never changed afterwards (kept for history). */
  originalPlannedDate: DateKey | null;
  deadline: DateKey | null;
  notes?: string;
  subtasks: Subtask[];
  estimatedMinutes?: number;
  pinned: boolean;
  pinnedAt?: string;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
  /** Soft delete. Set when deleted; the task is hidden but recoverable. */
  deletedAt?: string;
  // Phase 4 (recurring tasks)
  seriesId?: string;
  occurrenceDate?: DateKey;
}

export const SIGNIFICANCE_LABELS: Record<Significance, string> = {
  5: 'Critical',
  4: 'Very important',
  3: 'Important',
  2: 'Minor',
  1: 'Optional',
};

export const CATEGORY_LABELS: Record<Category, string> = {
  work: 'Work',
  personal: 'Personal',
};
