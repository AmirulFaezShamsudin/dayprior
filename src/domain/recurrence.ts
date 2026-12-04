/**
 * Recurring tasks.
 *
 * A `Series` holds the repeat rule and a template. Each occurrence is an
 * ordinary Task with `seriesId` and `occurrenceDate`, and its id is
 * `<seriesId>:<date>`. Because ids must be unique, the same occurrence can
 * never be created twice — duplicates are impossible by design.
 *
 * Generation rules:
 *  - Occurrences are created up to tomorrow (so Upcoming shows tomorrow's).
 *  - If the app wasn't opened for a while, only the most recent missed
 *    occurrence is created (a missed weekly report is kept; a daily habit
 *    doesn't pile up into many copies).
 *  - Completing or deleting an occurrence affects only that occurrence.
 */
import { addDays, daysBetween } from './dates';
import type { Category, DateKey, Significance, Task } from './types';

export type Frequency = 'daily' | 'weekly' | 'monthly' | 'days' | 'interval';

export interface RecurrenceRule {
  freq: Frequency;
  /** For 'days': 0 = Sunday … 6 = Saturday. */
  daysOfWeek?: number[];
  /** For 'interval': every N days (N ≥ 2). */
  interval?: number;
}

export interface SeriesTemplate {
  title: string;
  category: Category;
  significance: Significance;
  notes?: string;
  subtaskTitles: string[];
  estimatedMinutes?: number;
  /** Deadline = occurrence date + this many days; null = no deadline. */
  deadlineOffset: number | null;
}

export interface Series {
  id: string;
  rule: RecurrenceRule;
  template: SeriesTemplate;
  startDate: DateKey;
  /** Last date that may have an occurrence (inclusive). null = forever. */
  endDate: DateKey | null;
  /** Occurrences have been generated up to and including this date. */
  generatedThrough: DateKey;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export const occurrenceId = (seriesId: string, date: DateKey) => `${seriesId}:${date}`;

/** Day of week, 0 = Sunday. */
export function weekday(date: DateKey): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

function lastDayOfMonth(date: DateKey): number {
  const [y, m] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function occursOn(rule: RecurrenceRule, start: DateKey, date: DateKey): boolean {
  if (date < start) return false;
  switch (rule.freq) {
    case 'daily':
      return true;
    case 'weekly':
      return weekday(date) === weekday(start);
    case 'monthly': {
      // e.g. started on the 31st → last day of shorter months
      const startDay = Number(start.slice(8, 10));
      return Number(date.slice(8, 10)) === Math.min(startDay, lastDayOfMonth(date));
    }
    case 'days':
      return (rule.daysOfWeek ?? []).includes(weekday(date));
    case 'interval': {
      const n = Math.max(1, rule.interval ?? 1);
      return daysBetween(start, date) % n === 0;
    }
  }
}

/** All occurrence dates in [from, to], inclusive. */
export function occurrencesBetween(series: Pick<Series, 'rule' | 'startDate' | 'endDate'>, from: DateKey, to: DateKey): DateKey[] {
  const out: DateKey[] = [];
  const last = series.endDate && series.endDate < to ? series.endDate : to;
  for (let d = from < series.startDate ? series.startDate : from; d <= last; d = addDays(d, 1)) {
    if (occursOn(series.rule, series.startDate, d)) out.push(d);
  }
  return out;
}

/** Next occurrence on or after `from`, within a year. */
export function nextOccurrence(series: Pick<Series, 'rule' | 'startDate' | 'endDate'>, from: DateKey): DateKey | null {
  return occurrencesBetween(series, from, addDays(from, 366))[0] ?? null;
}

/** Dates that should be generated now for this series. */
export function datesToGenerate(series: Series, today: DateKey): DateKey[] {
  if (series.deletedAt) return [];
  const from = addDays(series.generatedThrough, 1);
  const to = addDays(today, 1);
  if (from > to) return [];
  const dates = occurrencesBetween(series, from, to);
  const past = dates.filter((d) => d < today);
  const current = dates.filter((d) => d >= today);
  return [...past.slice(-1), ...current];
}

export function buildOccurrence(series: Series, date: DateKey, nowIso: string): Task {
  const t = series.template;
  return {
    id: occurrenceId(series.id, date),
    title: t.title,
    category: t.category,
    significance: t.significance,
    plannedDate: date,
    originalPlannedDate: date,
    deadline: t.deadlineOffset === null ? null : addDays(date, t.deadlineOffset),
    notes: t.notes,
    subtasks: t.subtaskTitles.map((title, i) => ({ id: `${date}-${i}`, title, done: false })),
    estimatedMinutes: t.estimatedMinutes,
    pinned: false,
    completed: false,
    createdAt: nowIso,
    updatedAt: nowIso,
    seriesId: series.id,
    occurrenceDate: date,
  };
}

export function describeRule(rule: RecurrenceRule): string {
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  switch (rule.freq) {
    case 'daily': return 'Every day';
    case 'weekly': return 'Every week';
    case 'monthly': return 'Every month';
    case 'interval': return `Every ${rule.interval ?? 2} days`;
    case 'days': {
      const d = [...(rule.daysOfWeek ?? [])].sort();
      if (d.join() === '1,2,3,4,5') return 'Weekdays';
      // Show Monday first
      return d.sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((i) => names[i]).join(', ') || 'No days chosen';
    }
  }
}
