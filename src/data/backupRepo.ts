/**
 * Whole-database export and restore (tasks, repeating series, history).
 */
import { db } from './db';
import type { BackupData } from '../domain/backup';

export const backupRepo = {
  async exportAll(): Promise<BackupData> {
    const [tasks, series, dayLogs] = await Promise.all([db.tasks.toArray(), db.series.toArray(), db.dayLogs.toArray()]);
    return { tasks, series, dayLogs };
  },

  /**
   * Replace EVERYTHING with the backup's contents, in one transaction:
   * if anything fails, nothing changes.
   */
  async restoreAll(data: BackupData): Promise<void> {
    await db.transaction('rw', db.tasks, db.series, db.dayLogs, async () => {
      await Promise.all([db.tasks.clear(), db.series.clear(), db.dayLogs.clear()]);
      await db.tasks.bulkAdd(data.tasks);
      await db.series.bulkAdd(data.series);
      await db.dayLogs.bulkAdd(data.dayLogs);
    });
  },
};
