/**
 * History: what was done each day, plus weekly and monthly summaries.
 *
 * A DayLog is a small snapshot saved while the app is open: which tasks were
 * on that day's checklist and which were completed. It lets History show
 * "6 of 8 done" for past days.
 */
import { addDays, daysBetween } from './dates';
import { weekday } from './recurrence';
import type { Category, DateKey, Task } from './types';

export interface DayLog {
  date: DateKey;
  plannedIds: string[];
  completedIds: string[];
}

export type ToDateKey = (iso: string) => DateKey;

/** Completed (not deleted) tasks grouped by the day they were completed. */
export function completionsByDay(tasks: Task[], toDateKey: ToDateKey): Map<DateKey, Task[]> {
  const map = new Map<DateKey, Task[]>();
  for (const t of tasks) {
    if (!t.completed || !t.completedAt || t.deletedAt) continue;
    const day = toDateKey(t.completedAt);
    map.set(day, [...(map.get(day) ?? []), t]);
  }
  for (const list of map.values()) list.sort((a, b) => b.completedAt!.localeCompare(a.completedAt!));
  return map;
}

/** Monday of the week containing `date` (weeks start on Monday). */
export function startOfWeek(date: DateKey): DateKey {
  return addDays(date, -((weekday(date) + 6) % 7));
}

export interface PeriodSummary {
  total: number;
  byCategory: Record<Category, number>;
}

function summarise(tasks: Task[]): PeriodSummary {
  return {
    total: tasks.length,
    byCategory: {
      work: tasks.filter((t) => t.category === 'work').length,
      personal: tasks.filter((t) => t.category === 'personal').length,
    },
  };
}

export interface WeekSummary extends PeriodSummary {
  start: DateKey;
  days: { date: DateKey; count: number }[]; // Monday → Sunday
  previousTotal: number;
}

export function weekSummary(tasks: Task[], today: DateKey, toDateKey: ToDateKey): WeekSummary {
  const byDay = completionsByDay(tasks, toDateKey);
  const start = startOfWeek(today);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(start, i);
    return { date, count: byDay.get(date)?.length ?? 0 };
  });
  const inWeek = (from: DateKey) =>
    [...byDay.entries()].filter(([d]) => d >= from && d <= addDays(from, 6)).flatMap(([, list]) => list);
  return {
    start,
    days,
    ...summarise(inWeek(start)),
    previousTotal: inWeek(addDays(start, -7)).length,
  };
}

export interface MonthSummary extends PeriodSummary {
  month: string; // "2026-12"
  activeDays: number;
  previousTotal: number;
}

export function monthSummary(tasks: Task[], today: DateKey, toDateKey: ToDateKey): MonthSummary {
  const byDay = completionsByDay(tasks, toDateKey);
  const month = today.slice(0, 7);
  const [y, m] = month.split('-').map(Number);
  const prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
  const entries = [...byDay.entries()];
  const thisMonth = entries.filter(([d]) => d.startsWith(month));
  return {
    month,
    ...summarise(thisMonth.flatMap(([, l]) => l)),
    activeDays: thisMonth.length,
    previousTotal: entries.filter(([d]) => d.startsWith(prev)).flatMap(([, l]) => l).length,
  };
}

export interface DayHistory {
  date: DateKey;
  /** Number of tasks on that day's checklist, if a log exists. */
  planned: number | null;
  completed: Task[];
  /** Tasks on that day's checklist that weren't completed that day. */
  notDone: Task[];
}

/** Past days, most recent first, that have a log or any completions. */
export function dayHistory(tasks: Task[], logs: DayLog[], toDateKey: ToDateKey, today: DateKey, limitDays = 60): DayHistory[] {
  const byDay = completionsByDay(tasks, toDateKey);
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const logByDate = new Map(logs.map((l) => [l.date, l]));
  const dates = new Set([...byDay.keys(), ...logByDate.keys()]);
  return [...dates]
    .filter((d) => d <= today && daysBetween(d, today) < limitDays)
    .sort((a, b) => b.localeCompare(a))
    .map((date) => {
      const log = logByDate.get(date);
      const completed = byDay.get(date) ?? [];
      const doneIds = new Set(completed.map((t) => t.id));
      const notDone = (log?.plannedIds ?? [])
        .filter((id) => !doneIds.has(id))
        .map((id) => byId.get(id))
        .filter((t): t is Task => !!t && !t.deletedAt && !(t.completedAt && toDateKey(t.completedAt) === date));
      return { date, planned: log ? Math.max(log.plannedIds.length, completed.length) : null, completed, notDone };
    })
    .filter((d) => d.completed.length > 0 || d.notDone.length > 0);
}

/** Format minutes as "1h 30m" / "45m". */
export function formatMinutes(min: number): string {
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}
