/**
 * Calendar-date helpers.
 *
 * All urgency calculations use calendar days in the app's timezone, never
 * elapsed 24-hour periods. A task due "tomorrow" is due tomorrow even if it
 * is 11:59 pm now.
 */
import type { DateKey } from './types';

export const DEFAULT_TIMEZONE = 'Asia/Kuala_Lumpur';

/** Today's date as "YYYY-MM-DD" in the given timezone. */
export function todayKey(timeZone = DEFAULT_TIMEZONE, now: Date = new Date()): DateKey {
  // The 'en-CA' locale formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** Whole calendar days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: DateKey, to: DateKey): number {
  const ms = Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

/** Add (or subtract) whole days to a date key. */
export function addDays(date: DateKey, days: number): DateKey {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Milliseconds until the next midnight in the given timezone. */
export function msUntilNextMidnight(timeZone = DEFAULT_TIMEZONE, now: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const elapsed = (get('hour') * 3600 + get('minute') * 60 + get('second')) * 1000 + now.getMilliseconds();
  return 86_400_000 - elapsed;
}

/** Human-friendly description of a deadline relative to today. */
export function describeDeadline(deadline: DateKey, today: DateKey): string {
  const d = daysBetween(today, deadline);
  if (d < 0) return d === -1 ? 'Overdue 1 day' : `Overdue ${-d} days`;
  if (d === 0) return 'Due today';
  if (d === 1) return 'Due tomorrow';
  if (d <= 7) return `Due in ${d} days`;
  return `Due ${formatShortDate(deadline)}`;
}

/** e.g. "Fri, 5 Dec" */
export function formatShortDate(date: DateKey): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
}

/** e.g. "Wednesday, 2 December 2026" */
export function formatLongDate(date: DateKey): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
}
