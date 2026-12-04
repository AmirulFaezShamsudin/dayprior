/**
 * JSON backup format and validation.
 *
 * A backup file looks like:
 *   { "app": "DayPrior", "format": 1, "exportedAt": "...", "tasks": [ ... ] }
 *
 * Imports are validated completely BEFORE anything is written, so a bad file
 * can never damage existing data.
 */
import type { Task } from './types';
import type { Series } from './recurrence';
import type { DayLog } from './history';

/** Format 2 (Phase 4) adds repeating series and day logs. Format 1 files still restore. */
export const BACKUP_FORMAT = 2;

export interface BackupData {
  tasks: Task[];
  series: Series[];
  dayLogs: DayLog[];
}

export interface BackupFile extends BackupData {
  app: 'DayPrior';
  format: number;
  exportedAt: string;
}

export function createBackup(data: BackupData | Task[], now = new Date()): BackupFile {
  const d = Array.isArray(data) ? { tasks: data, series: [], dayLogs: [] } : data;
  return { app: 'DayPrior', format: BACKUP_FORMAT, exportedAt: now.toISOString(), ...d };
}

export function backupFileName(now = new Date()): string {
  return `dayprior-backup-${now.toISOString().slice(0, 10)}.json`;
}

export type ValidationResult =
  | ({ ok: true } & BackupData)
  | { ok: false; error: string };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const isStr = (v: unknown): v is string => typeof v === 'string';
const isDateOrNull = (v: unknown) => v === null || (isStr(v) && DATE_RE.test(v));
const isOptStr = (v: unknown) => v === undefined || isStr(v);

function validateTask(raw: unknown, index: number): { task?: Task; error?: string } {
  const at = `Task ${index + 1}`;
  if (typeof raw !== 'object' || raw === null) return { error: `${at} is not an object.` };
  const t = raw as Record<string, unknown>;

  if (!isStr(t.id) || !t.id) return { error: `${at} has no id.` };
  if (!isStr(t.title) || !t.title.trim()) return { error: `${at} has no title.` };
  if (t.category !== 'work' && t.category !== 'personal') return { error: `${at} has an invalid category.` };
  if (![1, 2, 3, 4, 5].includes(t.significance as number)) return { error: `${at} has an invalid significance.` };
  if (!isDateOrNull(t.plannedDate)) return { error: `${at} has an invalid planned date.` };
  if (!isDateOrNull(t.deadline)) return { error: `${at} has an invalid deadline.` };
  if (t.originalPlannedDate !== undefined && !isDateOrNull(t.originalPlannedDate)) {
    return { error: `${at} has an invalid original planned date.` };
  }
  if (typeof t.completed !== 'boolean') return { error: `${at} has an invalid completion status.` };
  if (!isStr(t.createdAt)) return { error: `${at} has no creation date.` };
  for (const key of ['notes', 'completedAt', 'updatedAt', 'deletedAt', 'pinnedAt'] as const) {
    if (!isOptStr(t[key])) return { error: `${at} has an invalid ${key}.` };
  }
  const subtasks = t.subtasks ?? [];
  if (
    !Array.isArray(subtasks) ||
    !subtasks.every((s) => s && isStr(s.id) && isStr(s.title) && typeof s.done === 'boolean')
  ) {
    return { error: `${at} has invalid subtasks.` };
  }

  // Normalise: fill in fields older files may lack.
  const task: Task = {
    ...(t as unknown as Task),
    title: t.title.trim(),
    subtasks: subtasks as Task['subtasks'],
    pinned: t.pinned === true,
    originalPlannedDate: (t.originalPlannedDate as string | null | undefined) ?? (t.plannedDate as string | null),
    updatedAt: (t.updatedAt as string | undefined) ?? t.createdAt,
  };
  return { task };
}

export function validateBackup(text: string): ValidationResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: 'This file is not valid JSON.' };
  }
  if (typeof data !== 'object' || data === null) return { ok: false, error: 'This file is not a DayPrior backup.' };
  const d = data as Record<string, unknown>;
  if (d.app !== 'DayPrior') return { ok: false, error: 'This file is not a DayPrior backup.' };
  if (typeof d.format !== 'number' || d.format > BACKUP_FORMAT) {
    return { ok: false, error: 'This backup was made by a newer version of DayPrior.' };
  }
  if (!Array.isArray(d.tasks)) return { ok: false, error: 'The backup contains no task list.' };

  const tasks: Task[] = [];
  const ids = new Set<string>();
  for (let i = 0; i < d.tasks.length; i++) {
    const { task, error } = validateTask(d.tasks[i], i);
    if (error) return { ok: false, error };
    if (ids.has(task!.id)) return { ok: false, error: `Task ${i + 1} duplicates another task's id.` };
    ids.add(task!.id);
    tasks.push(task!);
  }

  const series = d.series ?? [];
  if (!Array.isArray(series)) return { ok: false, error: 'The repeating-task list is damaged.' };
  for (let i = 0; i < series.length; i++) {
    const s = series[i] as Record<string, unknown> | null;
    const rule = s?.rule as Record<string, unknown> | undefined;
    const tpl = s?.template as Record<string, unknown> | undefined;
    if (
      !s || !isStr(s.id) || !isStr(s.startDate) || !DATE_RE.test(s.startDate) || !isStr(s.generatedThrough) ||
      !rule || !['daily', 'weekly', 'monthly', 'days', 'interval'].includes(rule.freq as string) ||
      !tpl || !isStr(tpl.title) || (tpl.category !== 'work' && tpl.category !== 'personal') ||
      ![1, 2, 3, 4, 5].includes(tpl.significance as number) || !Array.isArray(tpl.subtaskTitles)
    ) {
      return { ok: false, error: `Repeating task ${i + 1} is damaged.` };
    }
  }

  const dayLogs = d.dayLogs ?? [];
  if (
    !Array.isArray(dayLogs) ||
    !dayLogs.every((l) => l && isStr(l.date) && Array.isArray(l.plannedIds) && Array.isArray(l.completedIds))
  ) {
    return { ok: false, error: 'The history in this backup is damaged.' };
  }

  return { ok: true, tasks, series: series as Series[], dayLogs: dayLogs as DayLog[] };
}
