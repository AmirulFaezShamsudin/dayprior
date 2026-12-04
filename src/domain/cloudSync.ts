/**
 * Cloud backup rules (pure logic, no network).
 *
 * The cloud holds one row per task, repeating series and day log:
 *   { kind: 'task' | 'series' | 'daylog', id, data }
 *
 * Backing up = make the cloud match this phone (upload everything, remove
 * rows the phone no longer has). Safety rules stop a phone with no or very
 * little data from wiping a fuller cloud copy — e.g. a new phone, or after
 * the Home Screen icon was removed.
 */
import type { BackupData } from './backup';

export type RowKind = 'task' | 'series' | 'daylog';

export interface CloudRow {
  kind: RowKind;
  id: string;
  data: unknown;
  updated_at?: string;
}

export const rowKey = (r: { kind: RowKind; id: string }) => `${r.kind}|${r.id}`;

export function toRows(d: BackupData): CloudRow[] {
  return [
    ...d.tasks.map((t) => ({ kind: 'task' as const, id: t.id, data: t })),
    ...d.series.map((s) => ({ kind: 'series' as const, id: s.id, data: s })),
    ...d.dayLogs.map((l) => ({ kind: 'daylog' as const, id: l.date, data: l })),
  ];
}

/** Rebuild backup data from cloud rows (validate the result before using it). */
export function fromRows(rows: CloudRow[]): { tasks: unknown[]; series: unknown[]; dayLogs: unknown[] } {
  return {
    tasks: rows.filter((r) => r.kind === 'task').map((r) => r.data),
    series: rows.filter((r) => r.kind === 'series').map((r) => r.data),
    dayLogs: rows.filter((r) => r.kind === 'daylog').map((r) => r.data),
  };
}

export interface MirrorPlan {
  upload: CloudRow[];
  remove: { kind: RowKind; id: string }[];
  /** If set, the backup must not run automatically; ask the user. */
  blocked: null | 'local-empty' | 'large-removal';
}

/**
 * Work out what to upload and remove so the cloud matches this phone.
 * `force` = the user explicitly confirmed (skips the safety block).
 */
export function planMirror(local: BackupData, cloudKeys: { kind: RowKind; id: string }[], force = false): MirrorPlan {
  const upload = toRows(local);
  const localKeys = new Set(upload.map(rowKey));
  const remove = cloudKeys.filter((k) => !localKeys.has(rowKey(k)));

  const cloudTasks = cloudKeys.filter((k) => k.kind === 'task').length;
  const removedTasks = remove.filter((k) => k.kind === 'task').length;

  let blocked: MirrorPlan['blocked'] = null;
  if (!force) {
    if (local.tasks.length === 0 && cloudTasks > 0) blocked = 'local-empty';
    // Removing more than half of a sizeable cloud copy is unusual: ask first.
    else if (cloudTasks >= 10 && removedTasks > cloudTasks / 2) blocked = 'large-removal';
  }
  return { upload, remove, blocked };
}

/** Split an array into chunks (Supabase requests are kept small). */
export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
