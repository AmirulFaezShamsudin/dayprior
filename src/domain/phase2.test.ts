import { describe, expect, it } from 'vitest';
import { makeTask } from '../test/factory';
import { addDays } from './dates';
import { createBackup, validateBackup } from './backup';
import { applyFilters, DEFAULT_FILTERS } from './filters';
import { carriedOverTasks, dueSoonNotPlanned, plannedForToday } from './planning';
import { groupUpcoming } from './upcoming';

const TODAY = '2026-12-02';
const ids = (tasks: { id: string }[]) => tasks.map((t) => t.id);

describe('Morning Planning lists', () => {
  const tasks = [
    makeTask({ id: 'old-high', plannedDate: '2026-11-30', significance: 5, deadline: TODAY }),
    makeTask({ id: 'old-low', plannedDate: '2026-12-01', significance: 1 }),
    makeTask({ id: 'today', plannedDate: TODAY }),
    makeTask({ id: 'due-soon-later', plannedDate: addDays(TODAY, 5), deadline: addDays(TODAY, 3) }),
    makeTask({ id: 'due-soon-someday', plannedDate: null, deadline: addDays(TODAY, 1) }),
    makeTask({ id: 'due-far', plannedDate: null, deadline: addDays(TODAY, 20) }),
    makeTask({ id: 'old-done', plannedDate: '2026-11-30', completed: true, completedAt: '2026-11-30T03:00:00Z' }),
    makeTask({ id: 'old-deleted', plannedDate: '2026-11-30', deletedAt: '2026-12-01T00:00:00Z' }),
  ];

  it('carried over = open, not deleted, planned before today, highest priority first', () => {
    expect(ids(carriedOverTasks(tasks, TODAY))).toEqual(['old-high', 'old-low']);
  });

  it('planned for today', () => {
    expect(ids(plannedForToday(tasks, TODAY))).toEqual(['today']);
  });

  it('due soon but not planned for today', () => {
    expect(ids(dueSoonNotPlanned(tasks, TODAY))).toEqual(['due-soon-someday', 'due-soon-later']);
  });

  it('an overdue task planned for later is suggested', () => {
    const t = makeTask({ id: 'overdue-later', plannedDate: addDays(TODAY, 2), deadline: addDays(TODAY, -1) });
    expect(ids(dueSoonNotPlanned([t], TODAY))).toEqual(['overdue-later']);
  });
});

describe('groupUpcoming', () => {
  it('groups by planned date and lists deadlines in date order', () => {
    const tasks = [
      makeTask({ id: 'tmrw', plannedDate: addDays(TODAY, 1) }),
      makeTask({ id: 'in5', plannedDate: addDays(TODAY, 5), deadline: addDays(TODAY, 10) }),
      makeTask({ id: 'in7', plannedDate: addDays(TODAY, 7) }),
      makeTask({ id: 'in8', plannedDate: addDays(TODAY, 8) }),
      makeTask({ id: 'someday', plannedDate: null, deadline: addDays(TODAY, 3) }),
      makeTask({ id: 'today', plannedDate: TODAY, deadline: TODAY }),
      makeTask({ id: 'far-deadline', plannedDate: TODAY, deadline: addDays(TODAY, 30) }),
      makeTask({ id: 'done', plannedDate: addDays(TODAY, 1), completed: true }),
    ];
    const g = groupUpcoming(tasks, TODAY);
    expect(ids(g.tomorrow)).toEqual(['tmrw']);
    expect(ids(g.nextSevenDays).sort()).toEqual(['in5', 'in7']);
    expect(ids(g.later)).toEqual(['in8']);
    expect(ids(g.someday)).toEqual(['someday']);
    expect(ids(g.deadlines)).toEqual(['today', 'someday', 'in5']);
  });
});

describe('applyFilters', () => {
  const tasks = [
    makeTask({ id: 'w-crit', category: 'work', significance: 5, deadline: TODAY, title: 'Ethics amendment', createdAt: '2026-11-01T00:00:00Z' }),
    makeTask({ id: 'p-low', category: 'personal', significance: 1, title: 'Book dentist', notes: 'call clinic', createdAt: '2026-11-03T00:00:00Z' }),
    makeTask({ id: 'w-over', category: 'work', significance: 2, deadline: addDays(TODAY, -2), title: 'Inventory', createdAt: '2026-11-02T00:00:00Z' }),
    makeTask({ id: 'done', category: 'work', completed: true, title: 'Old report' }),
    makeTask({ id: 'p-sub', category: 'personal', title: 'Groceries', subtasks: [{ id: 's', title: 'Buy rice', done: false }] }),
  ];
  const f = (over = {}) => ids(applyFilters(tasks, { ...DEFAULT_FILTERS, ...over }, TODAY));

  it('defaults to open tasks by priority', () => {
    expect(f()).toEqual(['w-crit', 'w-over', 'p-sub', 'p-low']);
  });
  it('searches title, notes and subtasks, ignoring case', () => {
    expect(f({ search: 'ETHICS' })).toEqual(['w-crit']);
    expect(f({ search: 'clinic' })).toEqual(['p-low']);
    expect(f({ search: 'rice' })).toEqual(['p-sub']);
  });
  it('filters by category, priority level, status and deadline', () => {
    expect(f({ categories: ['personal'] })).toEqual(['p-sub', 'p-low']);
    expect(f({ levels: ['critical'] })).toEqual(['w-crit']);
    expect(f({ status: 'done' })).toEqual(['done']);
    expect(f({ status: 'all' })).toHaveLength(5);
    expect(f({ deadline: 'overdue' })).toEqual(['w-over']);
    expect(f({ deadline: 'none' })).toEqual(['p-sub', 'p-low']);
  });
  it('sorts by deadline, newest and title', () => {
    expect(f({ sort: 'deadline' })).toEqual(['w-over', 'w-crit', 'p-sub', 'p-low']);
    expect(f({ sort: 'newest' })[0]).toBe('p-sub');
    expect(f({ sort: 'title' })).toEqual(['p-low', 'w-crit', 'p-sub', 'w-over']);
  });
});

describe('backup validation', () => {
  it('round-trips a backup', () => {
    const tasks = [makeTask({ id: 'a' }), makeTask({ id: 'b', deadline: TODAY, subtasks: [{ id: 's', title: 'x', done: true }] })];
    const result = validateBackup(JSON.stringify(createBackup(tasks)));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.tasks).toEqual(tasks);
  });

  it('restores format 1 files (no series or history) and validates series', () => {
    const v1 = { app: 'DayPrior', format: 1, exportedAt: '', tasks: [makeTask({ id: 'v1' })] };
    const r = validateBackup(JSON.stringify(v1));
    expect(r.ok && r.series.length === 0 && r.dayLogs.length === 0).toBe(true);
    const bad = { ...v1, format: 2, series: [{ id: 'x', rule: { freq: 'yearly' } }] };
    const r2 = validateBackup(JSON.stringify(bad));
    expect(r2.ok).toBe(false);
  });

  it.each([
    ['not JSON', 'hello', 'not valid JSON'],
    ['wrong app', JSON.stringify({ app: 'Other', format: 1, tasks: [] }), 'not a DayPrior backup'],
    ['newer format', JSON.stringify({ app: 'DayPrior', format: 99, tasks: [] }), 'newer version'],
    ['no tasks', JSON.stringify({ app: 'DayPrior', format: 1 }), 'no task list'],
  ])('rejects %s', (_l, text, msg) => {
    const r = validateBackup(text);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain(msg);
  });

  it.each([
    ['missing title', { title: '' }, 'no title'],
    ['bad category', { category: 'fun' }, 'invalid category'],
    ['bad significance', { significance: 9 }, 'invalid significance'],
    ['bad deadline', { deadline: '5/12/2026' }, 'invalid deadline'],
    ['bad subtasks', { subtasks: [{ title: 1 }] }, 'invalid subtasks'],
  ])('rejects a task with %s', (_l, override, msg) => {
    const bad = { ...makeTask(), ...override };
    const r = validateBackup(JSON.stringify(createBackup([bad as never])));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain(msg);
  });

  it('rejects duplicate ids', () => {
    const r = validateBackup(JSON.stringify(createBackup([makeTask({ id: 'x' }), makeTask({ id: 'x' })])));
    expect(r.ok).toBe(false);
  });

  it('fills in fields that older files lack', () => {
    const { subtasks: _s, pinned: _p, originalPlannedDate: _o, updatedAt: _u, ...old } = makeTask({ id: 'old' });
    const r = validateBackup(JSON.stringify({ app: 'DayPrior', format: 1, exportedAt: '', tasks: [old] }));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.tasks[0].subtasks).toEqual([]);
      expect(r.tasks[0].pinned).toBe(false);
      expect(r.tasks[0].originalPlannedDate).toBe(old.plannedDate);
      expect(r.tasks[0].updatedAt).toBe(old.createdAt);
    }
  });
});
