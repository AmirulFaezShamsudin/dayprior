/**
 * Local database (IndexedDB via Dexie).
 *
 * Only the repositories (taskRepo.ts, seriesRepo.ts, historyRepo.ts) should
 * import this file. Keeping all database access in one place means cloud
 * backup can be added without touching the rest of the app.
 */
import Dexie, { type EntityTable } from 'dexie';
import type { Task } from '../domain/types';
import type { Series } from '../domain/recurrence';
import type { DayLog } from '../domain/history';

export const db = new Dexie('dayprior') as Dexie & {
  tasks: EntityTable<Task, 'id'>;
  series: EntityTable<Series, 'id'>;
  dayLogs: EntityTable<DayLog, 'date'>;
};

// Version 1 schema. Only indexed fields are listed; other fields are still stored.
db.version(1).stores({
  tasks: 'id, category, plannedDate, deadline, completed, updatedAt, deletedAt',
});

// Version 2 (Phase 4): recurring series and daily history snapshots.
// Existing data is kept; Dexie upgrades it automatically.
db.version(2).stores({
  tasks: 'id, category, plannedDate, deadline, completed, updatedAt, deletedAt, seriesId',
  series: 'id, deletedAt',
  dayLogs: 'date',
});

/**
 * Ask the browser not to clear our storage under pressure.
 * Safari may still decide; backups remain essential.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage?.persist) {
      if (await navigator.storage.persisted()) return true;
      return await navigator.storage.persist();
    }
  } catch {
    /* not supported */
  }
  return false;
}
