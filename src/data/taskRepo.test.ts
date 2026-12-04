import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { db } from './db';
import { taskRepo } from './taskRepo';

beforeEach(async () => {
  await db.tasks.clear();
});

describe('taskRepo', () => {
  it('creates a task with defaults and keeps the original planned date', async () => {
    const t = await taskRepo.create({
      title: '  Draft grant report ', category: 'work', significance: 4,
      plannedDate: '2026-12-02', deadline: '2026-12-11',
    });
    expect(t.title).toBe('Draft grant report');
    expect(t.originalPlannedDate).toBe('2026-12-02');
    expect(t.completed).toBe(false);
    expect(t.id).toMatch(/[0-9a-f-]{36}/);
  });

  it('data survives a "refresh" (closing and reopening the database)', async () => {
    const t = await taskRepo.create({
      title: 'Pay utilities', category: 'personal', significance: 3,
      plannedDate: '2026-12-02', deadline: null,
    });
    db.close();
    const reopened = new Dexie('dayprior');
    reopened.version(1).stores({ tasks: 'id' });
    await reopened.open();
    const loaded = await reopened.table('tasks').get(t.id);
    expect(loaded.title).toBe('Pay utilities');
    reopened.close();
    await db.open();
  });

  it('completes and reopens, setting and clearing completedAt and unpinning', async () => {
    const t = await taskRepo.create({ title: 'A', category: 'work', significance: 2, plannedDate: null, deadline: null });
    await taskRepo.update(t.id, { pinned: true, pinnedAt: new Date().toISOString() });
    await taskRepo.setCompleted(t.id, true);
    let saved = await taskRepo.get(t.id);
    expect(saved?.completed).toBe(true);
    expect(saved?.completedAt).toBeTruthy();
    expect(saved?.pinned).toBe(false);
    await taskRepo.setCompleted(t.id, false);
    saved = await taskRepo.get(t.id);
    expect(saved?.completed).toBe(false);
    expect(saved?.completedAt).toBeUndefined();
  });

  it('soft-deletes and restores', async () => {
    const t = await taskRepo.create({ title: 'B', category: 'work', significance: 2, plannedDate: null, deadline: null });
    await taskRepo.softDelete(t.id);
    expect(await taskRepo.listActive()).toHaveLength(0);
    await taskRepo.restore(t.id);
    expect(await taskRepo.listActive()).toHaveLength(1);
  });

  it('applies a morning plan without touching deadlines or original dates', async () => {
    const old = await taskRepo.create({ title: 'Old', category: 'work', significance: 3, plannedDate: '2026-11-28', deadline: '2026-12-10' });
    const someday = await taskRepo.create({ title: 'Someday', category: 'work', significance: 3, plannedDate: null, deadline: '2026-12-03' });
    const keep = await taskRepo.create({ title: 'Keep', category: 'work', significance: 3, plannedDate: '2026-11-30', deadline: null });
    await taskRepo.applyPlan(
      { addToToday: [someday.id, keep.id], moveLater: [{ id: old.id, date: '2026-12-03' }] },
      '2026-12-02',
    );
    const [o, s, k] = await Promise.all([taskRepo.get(old.id), taskRepo.get(someday.id), taskRepo.get(keep.id)]);
    expect(o?.plannedDate).toBe('2026-12-03');
    expect(o?.originalPlannedDate).toBe('2026-11-28');
    expect(o?.deadline).toBe('2026-12-10');
    expect(s?.plannedDate).toBe('2026-12-02');
    expect(k?.plannedDate).toBe('2026-11-30'); // already on today's list: left alone
  });

  it('pins and unpins', async () => {
    const t = await taskRepo.create({ title: 'P', category: 'work', significance: 1, plannedDate: null, deadline: null });
    await taskRepo.setPinned(t.id, true);
    expect((await taskRepo.get(t.id))?.pinnedAt).toBeTruthy();
    await taskRepo.setPinned(t.id, false);
    expect((await taskRepo.get(t.id))?.pinned).toBe(false);
  });

  it('backup and restore replaces all tasks', async () => {
    const a = await taskRepo.create({ title: 'A', category: 'work', significance: 1, plannedDate: null, deadline: null });
    const backup = await taskRepo.exportAll();
    await taskRepo.create({ title: 'B', category: 'work', significance: 1, plannedDate: null, deadline: null });
    await taskRepo.replaceAll(backup);
    const all = await taskRepo.exportAll();
    expect(all.map((t) => t.id)).toEqual([a.id]);
  });

  it('a failed restore leaves existing data untouched', async () => {
    const a = await taskRepo.create({ title: 'A', category: 'work', significance: 1, plannedDate: null, deadline: null });
    const dupes = [{ ...a, id: 'same' }, { ...a, id: 'same' }]; // bulkAdd fails on duplicate keys
    await expect(taskRepo.replaceAll(dupes)).rejects.toThrow();
    const all = await taskRepo.exportAll();
    expect(all.map((t) => t.id)).toEqual([a.id]);
  });

  it('updates bump updatedAt', async () => {
    const t = await taskRepo.create({ title: 'C', category: 'work', significance: 2, plannedDate: null, deadline: null });
    await new Promise((r) => setTimeout(r, 5));
    await taskRepo.update(t.id, { significance: 5 });
    const saved = await taskRepo.get(t.id);
    expect(saved!.updatedAt > t.updatedAt).toBe(true);
    expect(saved!.significance).toBe(5);
  });
});
