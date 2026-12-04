/**
 * Local database (IndexedDB via Dexie).
 *
 * Only the repository (taskRepo.ts) should import this file. Keeping all
 * database access in one place means cloud backup can be added later
 * without touching the rest of the app.
 */
import Dexie, { type EntityTable } from 'dexie';
import type { Task } from '../domain/types';

export const db = new Dexie('dayprior') as Dexie & {
  tasks: EntityTable<Task, 'id'>;
};

// Version 1 schema. Only indexed fields are listed; other fields are still stored.
db.version(1).stores({
  tasks: 'id, category, plannedDate, deadline, completed, updatedAt, deletedAt',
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
