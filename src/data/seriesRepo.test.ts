import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from './db';
import { seriesRepo } from './seriesRepo';
import { taskRepo } from './taskRepo';

const TODAY = '2026-12-02';
const template = { title: 'Check incubator', category: 'work' as const, significance: 3 as const, subtaskTitles: [], deadlineOffset: 0 };

beforeEach(async () => {
  await db.tasks.clear();
  await db.series.clear();
});

describe('seriesRepo', () => {
  it('creates today and tomorrow, and never duplicates', async () => {
    const s = await seriesRepo.create(template, { freq: 'daily' }, TODAY, TODAY);
    await seriesRepo.generateAll(TODAY);
    await seriesRepo.generateAll(TODAY);
    const tasks = await db.tasks.where('seriesId').equals(s.id).toArray();
    expect(tasks.map((t) => t.occurrenceDate).sort()).toEqual(['2026-12-02', '2026-12-03']);
    expect(tasks[0].deadline).toBe(tasks[0].occurrenceDate);
  });

  it('the next day adds only the new occurrence', async () => {
    const s = await seriesRepo.create(template, { freq: 'daily' }, TODAY, TODAY);
    await seriesRepo.generateAll('2026-12-03');
    expect(await db.tasks.where('seriesId').equals(s.id).count()).toBe(3);
  });

  it('completing one occurrence does not affect the others', async () => {
    const s = await seriesRepo.create(template, { freq: 'daily' }, TODAY, TODAY);
    await taskRepo.setCompleted(`${s.id}:${TODAY}`, true);
    await seriesRepo.generateAll('2026-12-03');
    const open = (await db.tasks.where('seriesId').equals(s.id).toArray()).filter((t) => !t.completed);
    expect(open.map((t) => t.occurrenceDate).sort()).toEqual(['2026-12-03', '2026-12-04']);
  });

  it('a deleted occurrence is not re-created', async () => {
    const s = await seriesRepo.create(template, { freq: 'daily' }, TODAY, TODAY);
    await taskRepo.softDelete(`${s.id}:${TODAY}`);
    await seriesRepo.generateAll(TODAY);
    expect((await taskRepo.listActive()).map((t) => t.occurrenceDate)).toEqual(['2026-12-03']);
  });

  it('stopping removes open future occurrences', async () => {
    const s = await seriesRepo.create(template, { freq: 'daily' }, TODAY, TODAY);
    await seriesRepo.stopAfter(s.id, TODAY);
    await seriesRepo.generateAll('2026-12-05');
    expect((await db.tasks.toArray()).map((t) => t.occurrenceDate)).toEqual([TODAY]);
  });

  it('editing from an occurrence replaces open future ones', async () => {
    const s = await seriesRepo.create(template, { freq: 'daily' }, TODAY, TODAY);
    await seriesRepo.updateFrom(s.id, TODAY, { ...template, title: 'Check CO2 incubator' }, { freq: 'daily' }, TODAY);
    const tomorrow = await taskRepo.get(`${s.id}:2026-12-03`);
    expect(tomorrow?.title).toBe('Check CO2 incubator');
  });
});
