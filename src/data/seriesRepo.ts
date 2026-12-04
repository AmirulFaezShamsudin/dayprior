/**
 * Recurring series: create, generate occurrences, edit, stop.
 */
import { db } from './db';
import { addDays } from '../domain/dates';
import { buildOccurrence, datesToGenerate, type RecurrenceRule, type Series, type SeriesTemplate } from '../domain/recurrence';
import type { DateKey } from '../domain/types';

const now = () => new Date().toISOString();

export const seriesRepo = {
  async create(template: SeriesTemplate, rule: RecurrenceRule, startDate: DateKey, today: DateKey): Promise<Series> {
    const ts = now();
    const series: Series = {
      id: crypto.randomUUID(),
      rule,
      template,
      startDate,
      endDate: null,
      generatedThrough: addDays(startDate, -1),
      createdAt: ts,
      updatedAt: ts,
    };
    await db.series.add(series);
    await this.generateAll(today);
    return series;
  },

  /**
   * Create any occurrences that are due. Safe to call any number of times:
   * an occurrence that already exists (even deleted) is never re-created.
   */
  async generateAll(today: DateKey): Promise<number> {
    let created = 0;
    await db.transaction('rw', db.tasks, db.series, async () => {
      const all = await db.series.toArray();
      for (const s of all) {
        const dates = datesToGenerate(s, today);
        for (const date of dates) {
          const occ = buildOccurrence(s, date, now());
          if (!(await db.tasks.get(occ.id))) {
            await db.tasks.add(occ);
            created++;
          }
        }
        const through = addDays(today, 1);
        if (!s.deletedAt && s.generatedThrough < through) {
          await db.series.update(s.id, { generatedThrough: through });
        }
      }
    });
    return created;
  },

  async get(id: string): Promise<Series | undefined> {
    return db.series.get(id);
  },

  /**
   * Change the rule/template from a given occurrence onwards. Open future
   * occurrences are replaced; completed ones and the past are left alone.
   */
  async updateFrom(seriesId: string, fromDate: DateKey, template: SeriesTemplate, rule: RecurrenceRule, today: DateKey): Promise<void> {
    await db.transaction('rw', db.tasks, db.series, async () => {
      await this.removeOpenAfter(seriesId, fromDate);
      await db.series.update(seriesId, { template, rule, startDate: fromDate, generatedThrough: fromDate, updatedAt: now() });
    });
    await this.generateAll(today);
  },

  /** Stop repeating after `fromDate` (that occurrence itself stays). */
  async stopAfter(seriesId: string, fromDate: DateKey): Promise<void> {
    await db.transaction('rw', db.tasks, db.series, async () => {
      await this.removeOpenAfter(seriesId, fromDate);
      await db.series.update(seriesId, { endDate: fromDate, updatedAt: now() });
    });
  },

  async removeOpenAfter(seriesId: string, date: DateKey): Promise<void> {
    const future = await db.tasks
      .where('seriesId').equals(seriesId)
      .filter((t) => !t.completed && !!t.occurrenceDate && t.occurrenceDate > date)
      .toArray();
    await db.tasks.bulkDelete(future.map((t) => t.id));
  },

  async listActive(): Promise<Series[]> {
    return (await db.series.toArray()).filter((s) => !s.deletedAt);
  },
};
