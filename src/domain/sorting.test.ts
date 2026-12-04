import { describe, expect, it } from 'vitest';
import { makeTask } from '../test/factory';
import { addDays, todayKey } from './dates';
import { sortTasks } from './sorting';
import { buildToday, isCarriedOver } from './today';

const TODAY = '2026-12-02';
const ids = (tasks: { id: string }[]) => tasks.map((t) => t.id);
const toKey = (iso: string) => todayKey('Asia/Kuala_Lumpur', new Date(iso));

describe('sortTasks', () => {
  it('puts higher scores first', () => {
    const low = makeTask({ id: 'low', significance: 1 });
    const high = makeTask({ id: 'high', significance: 5, deadline: TODAY });
    const mid = makeTask({ id: 'mid', significance: 3, deadline: addDays(TODAY, 2) });
    expect(ids(sortTasks([low, mid, high], TODAY))).toEqual(['high', 'mid', 'low']);
  });

  it('puts incomplete tasks before completed ones', () => {
    const done = makeTask({ id: 'done', significance: 5, deadline: TODAY, completed: true, completedAt: '2026-12-02T02:00:00Z' });
    const open = makeTask({ id: 'open', significance: 1 });
    expect(ids(sortTasks([done, open], TODAY))).toEqual(['open', 'done']);
  });

  it('orders completed tasks by most recently completed', () => {
    const early = makeTask({ id: 'early', completed: true, completedAt: '2026-12-02T01:00:00Z' });
    const late = makeTask({ id: 'late', completed: true, completedAt: '2026-12-02T05:00:00Z' });
    expect(ids(sortTasks([early, late], TODAY))).toEqual(['late', 'early']);
  });

  it('equal scores: earlier deadline first', () => {
    // both score 6: (urgency 2 × sig 3) and (urgency 3 × sig 2)
    const a = makeTask({ id: 'later', significance: 3, deadline: addDays(TODAY, 5) });
    const b = makeTask({ id: 'sooner', significance: 2, deadline: addDays(TODAY, 3) });
    expect(ids(sortTasks([a, b], TODAY))).toEqual(['sooner', 'later']);
  });

  it('equal scores: a task without a deadline counts as latest', () => {
    // both score 4: (no deadline × sig 4) and (urgency 2 × sig 2)
    const none = makeTask({ id: 'none', significance: 4, deadline: null });
    const dated = makeTask({ id: 'dated', significance: 2, deadline: addDays(TODAY, 6) });
    expect(ids(sortTasks([none, dated], TODAY))).toEqual(['dated', 'none']);
  });

  it('equal scores: a dated far deadline beats no deadline', () => {
    // Both score 4. Note: with the approved formula, equal score + equal
    // deadline always means equal significance, so rule 5 acts as a safety net.
    const dated = makeTask({ id: 'dated', significance: 4, deadline: addDays(TODAY, 30) });
    const none = makeTask({ id: 'none', significance: 4, deadline: null });
    expect(ids(sortTasks([none, dated], TODAY))).toEqual(['dated', 'none']);
  });

  it('identical tasks fall back to creation time', () => {
    const first = makeTask({ id: 'first', createdAt: '2026-12-01T01:00:00Z' });
    const second = makeTask({ id: 'second', createdAt: '2026-12-01T02:00:00Z' });
    expect(ids(sortTasks([second, first], TODAY))).toEqual(['first', 'second']);
  });

  it('pinned tasks go to the top without changing their score', () => {
    const pinnedLow = makeTask({ id: 'pinned', significance: 1, pinned: true, pinnedAt: '2026-12-02T01:00:00Z' });
    const critical = makeTask({ id: 'critical', significance: 5, deadline: TODAY });
    expect(ids(sortTasks([critical, pinnedLow], TODAY))).toEqual(['pinned', 'critical']);
  });

  it('re-sorts when the calendar date changes', () => {
    const farDeadline = makeTask({ id: 'report', significance: 4, deadline: '2026-12-10' }); // 8 days → 4
    const minorToday = makeTask({ id: 'minor', significance: 2, deadline: '2026-12-03' }); // tomorrow → 8
    expect(ids(sortTasks([farDeadline, minorToday], '2026-12-02'))).toEqual(['minor', 'report']);
    // A week later the report is due tomorrow (16) and the minor one is overdue (12)
    expect(ids(sortTasks([farDeadline, minorToday], '2026-12-09'))).toEqual(['report', 'minor']);
  });
});

describe('today checklist', () => {
  it('carries forward unfinished tasks from previous days without changing them', () => {
    const old = makeTask({ id: 'old', plannedDate: '2026-11-28', originalPlannedDate: '2026-11-28', deadline: '2026-12-10' });
    const result = buildToday([old], TODAY, toKey);
    expect(ids(result.byCategory.work)).toEqual(['old']);
    expect(isCarriedOver(old, TODAY)).toBe(true);
    expect(old.plannedDate).toBe('2026-11-28');
    expect(old.deadline).toBe('2026-12-10');
  });

  it('excludes future, someday, deleted and earlier-completed tasks', () => {
    const tasks = [
      makeTask({ id: 'today' }),
      makeTask({ id: 'future', plannedDate: addDays(TODAY, 1) }),
      makeTask({ id: 'someday', plannedDate: null }),
      makeTask({ id: 'deleted', deletedAt: '2026-12-02T01:00:00Z' }),
      makeTask({ id: 'done-yesterday', completed: true, completedAt: '2026-12-01T03:00:00Z' }),
      makeTask({ id: 'done-today', completed: true, completedAt: '2026-12-02T03:00:00Z' }),
    ];
    const result = buildToday(tasks, TODAY, toKey);
    expect(ids(result.byCategory.work)).toEqual(['today', 'done-today']);
  });

  it('splits by category and summarises', () => {
    const tasks = [
      makeTask({ id: 'w1', category: 'work', deadline: addDays(TODAY, -2) }),
      makeTask({ id: 'w2', category: 'work', completed: true, completedAt: '2026-12-02T03:00:00Z' }),
      makeTask({ id: 'p1', category: 'personal' }),
    ];
    const { byCategory, summary } = buildToday(tasks, TODAY, toKey);
    expect(ids(byCategory.work)).toEqual(['w1', 'w2']);
    expect(ids(byCategory.personal)).toEqual(['p1']);
    expect(summary).toEqual({ total: 3, completed: 1, remaining: 2, overdue: 1, progress: 1 / 3 });
  });

  it('completion time is judged by the Kuala Lumpur calendar day', () => {
    // 2 Dec 00:30 in KL = 1 Dec 16:30 UTC → counts as completed today
    const t = makeTask({ id: 'early', completed: true, completedAt: '2026-12-01T16:30:00Z' });
    expect(ids(buildToday([t], TODAY, toKey).byCategory.work)).toEqual(['early']);
  });
});
