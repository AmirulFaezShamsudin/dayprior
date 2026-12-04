/**
 * CSV export (opens in Excel, Numbers or Google Sheets).
 * Read-only export: CSV is for viewing and reporting. Use JSON backup to restore.
 */
import { getPriority, PRIORITY_LABELS } from './priority';
import { CATEGORY_LABELS, SIGNIFICANCE_LABELS, type DateKey, type Task } from './types';

const HEADERS = [
  'Title', 'Category', 'Significance', 'Significance label', 'Planned date', 'Original planned date',
  'Deadline', 'Priority score', 'Priority', 'Status', 'Completed at', 'Pinned', 'Subtasks done',
  'Subtasks total', 'Notes', 'Created at', 'ID',
];

/** Quote a value so commas, quotes and line breaks survive. */
export function csvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  let s = String(value);
  // Stop spreadsheets treating text like "=SUM(...)" as a formula.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function tasksToCsv(tasks: Task[], today: DateKey): string {
  const rows = tasks
    .filter((t) => !t.deletedAt)
    .map((t) => {
      const p = getPriority(t, today);
      return [
        t.title, CATEGORY_LABELS[t.category], t.significance, SIGNIFICANCE_LABELS[t.significance],
        t.plannedDate, t.originalPlannedDate, t.deadline,
        t.completed ? '' : p.score, t.completed ? '' : PRIORITY_LABELS[p.level],
        t.completed ? 'Done' : 'Open', t.completedAt, t.pinned ? 'Yes' : 'No',
        t.subtasks.filter((s) => s.done).length, t.subtasks.length, t.notes, t.createdAt, t.id,
      ].map(csvCell).join(',');
    });
  // The BOM (﻿) makes Excel read accented characters correctly.
  return '﻿' + [HEADERS.join(','), ...rows].join('\r\n');
}

export function csvFileName(now = new Date()): string {
  return `dayprior-tasks-${now.toISOString().slice(0, 10)}.csv`;
}
