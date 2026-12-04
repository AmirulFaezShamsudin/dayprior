/**
 * Daily checklist snapshots for History.
 */
import { db } from './db';
import type { DayLog } from '../domain/history';

export const historyRepo = {
  /** Save today's snapshot. Skips the write if nothing changed. */
  async saveDayLog(log: DayLog): Promise<void> {
    const existing = await db.dayLogs.get(log.date);
    const same =
      existing &&
      existing.plannedIds.join() === log.plannedIds.join() &&
      existing.completedIds.join() === log.completedIds.join();
    if (!same) await db.dayLogs.put(log);
  },

  async all(): Promise<DayLog[]> {
    return db.dayLogs.toArray();
  },

  async replaceAll(logs: DayLog[]): Promise<void> {
    await db.transaction('rw', db.dayLogs, async () => {
      await db.dayLogs.clear();
      await db.dayLogs.bulkAdd(logs);
    });
  },
};
