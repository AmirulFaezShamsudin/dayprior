import { describe, expect, it } from 'vitest';
import { makeTask } from '../test/factory';
import { createBackup, validateBackup } from './backup';
import { chunk, fromRows, planMirror, toRows, type RowKind } from './cloudSync';

const keys = (n: number, kind: RowKind = 'task') => Array.from({ length: n }, (_, i) => ({ kind, id: `t${i}` }));
const data = (ids: string[]) => ({ tasks: ids.map((id) => makeTask({ id })), series: [], dayLogs: [] });

describe('planMirror', () => {
  it('uploads everything and removes rows the phone no longer has', () => {
    const plan = planMirror(data(['t0', 't1']), keys(3));
    expect(plan.upload.map((r) => r.id)).toEqual(['t0', 't1']);
    expect(plan.remove).toEqual([{ kind: 'task', id: 't2' }]);
    expect(plan.blocked).toBeNull();
  });

  it('blocks an empty phone from wiping the cloud', () => {
    expect(planMirror(data([]), keys(5)).blocked).toBe('local-empty');
  });

  it('blocks removing more than half of a large cloud copy', () => {
    expect(planMirror(data(['t0', 't1']), keys(12)).blocked).toBe('large-removal');
  });

  it('allows it when the user confirms', () => {
    const plan = planMirror(data([]), keys(5), true);
    expect(plan.blocked).toBeNull();
    expect(plan.remove).toHaveLength(5);
  });

  it('first backup to an empty cloud is fine', () => {
    expect(planMirror(data([]), []).blocked).toBeNull();
    expect(planMirror(data(['a']), []).upload).toHaveLength(1);
  });

  it('only compares rows of the same kind', () => {
    const plan = planMirror(data(['x']), [{ kind: 'series', id: 'x' }]);
    expect(plan.remove).toEqual([{ kind: 'series', id: 'x' }]);
  });
});

describe('rows round trip', () => {
  it('cloud rows rebuild into a valid backup', () => {
    const d = {
      tasks: [makeTask({ id: 'a' })],
      series: [],
      dayLogs: [{ date: '2026-12-02', plannedIds: ['a'], completedIds: [] }],
    };
    const rows = toRows(d);
    expect(rows.map((r) => `${r.kind}:${r.id}`)).toEqual(['task:a', 'daylog:2026-12-02']);
    const rebuilt = { app: 'DayPrior', format: 2, exportedAt: '', ...fromRows(rows) };
    const v = validateBackup(JSON.stringify(rebuilt));
    expect(v.ok).toBe(true);
    if (v.ok) expect(v).toMatchObject({ tasks: d.tasks, dayLogs: d.dayLogs });
    expect(createBackup(d).format).toBe(2);
  });

  it('chunks', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });
});
