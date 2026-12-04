import { describe, expect, it } from 'vitest';
import { makeTask } from '../test/factory';
import { todayKey } from './dates';
import { dayHistory, formatMinutes, monthSummary, startOfWeek, weekSummary } from './history';

const TODAY = '2026-12-02'; // Wednesday
const toKey = (iso: string) => todayKey('Asia/Kuala_Lumpur', new Date(iso));
// 10:00 KL on a given day
const at = (day: string) => `${day}T02:00:00.000Z`;

const tasks = [
  makeTask({ id: 'mon', category: 'work', completed: true, completedAt: at('2026-11-30') }),
  makeTask({ id: 'tue1', category: 'personal', completed: true, completedAt: at('2026-12-01') }),
  makeTask({ id: 'tue2', category: 'work', completed: true, completedAt: at('2026-12-01') }),
  makeTask({ id: 'lastweek', category: 'work', completed: true, completedAt: at('2026-11-25') }),
  makeTask({ id: 'lastmonth', category: 'work', completed: true, completedAt: at('2026-11-02') }),
  makeTask({ id: 'deleted', completed: true, completedAt: at('2026-12-01'), deletedAt: at('2026-12-01') }),
  makeTask({ id: 'open', plannedDate: '2026-12-01' }),
];

describe('summaries', () => {
  it('week starts on Monday', () => {
    expect(startOfWeek(TODAY)).toBe('2026-11-30');
    expect(startOfWeek('2026-12-06')).toBe('2026-11-30'); // Sunday
    expect(startOfWeek('2026-11-30')).toBe('2026-11-30');
  });

  it('weekly summary counts per day and category, ignoring deleted tasks', () => {
    const w = weekSummary(tasks, TODAY, toKey);
    expect(w.days.map((d) => d.count)).toEqual([1, 2, 0, 0, 0, 0, 0]);
    expect(w.total).toBe(3);
    expect(w.byCategory).toEqual({ work: 2, personal: 1 });
    expect(w.previousTotal).toBe(1);
  });

  it('monthly summary', () => {
    const m = monthSummary(tasks, TODAY, toKey);
    expect(m.month).toBe('2026-12');
    expect(m.total).toBe(2);
    expect(m.activeDays).toBe(1);
    expect(m.previousTotal).toBe(3);
  });
});

describe('dayHistory', () => {
  it('combines logs and completions, most recent first', () => {
    const logs = [{ date: '2026-12-01', plannedIds: ['tue1', 'tue2', 'open'], completedIds: ['tue1', 'tue2'] }];
    const h = dayHistory(tasks, logs, toKey, TODAY);
    expect(h.map((d) => d.date)).toEqual(['2026-12-01', '2026-11-30', '2026-11-25', '2026-11-02']);
    expect(h[0].planned).toBe(3);
    expect(h[0].completed.map((t) => t.id).sort()).toEqual(['tue1', 'tue2']);
    expect(h[0].notDone.map((t) => t.id)).toEqual(['open']);
    expect(h[1].planned).toBeNull(); // no log for that day
  });
});

describe('formatMinutes', () => {
  it.each([[15, '15m'], [60, '1h'], [90, '1h 30m'], [135, '2h 15m']])('%i → %s', (m, s) => {
    expect(formatMinutes(m)).toBe(s);
  });
});
