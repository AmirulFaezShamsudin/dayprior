import { describe, expect, it } from 'vitest';
import {
  buildOccurrence, datesToGenerate, describeRule, nextOccurrence, occurrenceId, occurrencesBetween, occursOn, type Series,
} from './recurrence';

// 2 Dec 2026 is a Wednesday
const TODAY = '2026-12-02';

function series(over: Partial<Series> = {}): Series {
  return {
    id: 'S',
    rule: { freq: 'daily' },
    template: { title: 'Check incubator', category: 'work', significance: 3, subtaskTitles: [], deadlineOffset: null },
    startDate: TODAY,
    endDate: null,
    generatedThrough: '2026-12-01',
    createdAt: '2026-12-02T00:00:00Z',
    updatedAt: '2026-12-02T00:00:00Z',
    ...over,
  };
}

describe('occursOn', () => {
  it('daily', () => {
    expect(occursOn({ freq: 'daily' }, TODAY, '2026-12-03')).toBe(true);
    expect(occursOn({ freq: 'daily' }, TODAY, '2026-12-01')).toBe(false); // before start
  });
  it('weekly on the start weekday', () => {
    expect(occursOn({ freq: 'weekly' }, TODAY, '2026-12-09')).toBe(true);
    expect(occursOn({ freq: 'weekly' }, TODAY, '2026-12-10')).toBe(false);
  });
  it('monthly, clamping to the last day of short months', () => {
    expect(occursOn({ freq: 'monthly' }, '2026-01-31', '2026-02-28')).toBe(true);
    expect(occursOn({ freq: 'monthly' }, '2026-01-31', '2026-03-31')).toBe(true);
    expect(occursOn({ freq: 'monthly' }, '2026-01-31', '2026-03-30')).toBe(false);
    expect(occursOn({ freq: 'monthly' }, '2026-01-15', '2026-04-15')).toBe(true);
  });
  it('selected days of the week', () => {
    const rule = { freq: 'days' as const, daysOfWeek: [1, 3, 5] }; // Mon Wed Fri
    expect(occurrencesBetween({ rule, startDate: TODAY, endDate: null }, TODAY, '2026-12-08'))
      .toEqual(['2026-12-02', '2026-12-04', '2026-12-07']);
  });
  it('every N days', () => {
    const rule = { freq: 'interval' as const, interval: 3 };
    expect(occurrencesBetween({ rule, startDate: TODAY, endDate: null }, TODAY, '2026-12-10'))
      .toEqual(['2026-12-02', '2026-12-05', '2026-12-08']);
  });
  it('respects the end date', () => {
    expect(occurrencesBetween({ rule: { freq: 'daily' }, startDate: TODAY, endDate: '2026-12-03' }, TODAY, '2026-12-10'))
      .toEqual(['2026-12-02', '2026-12-03']);
  });
});

describe('datesToGenerate', () => {
  it('creates today and tomorrow for a new daily series', () => {
    expect(datesToGenerate(series(), TODAY)).toEqual(['2026-12-02', '2026-12-03']);
  });

  it('does nothing when already generated', () => {
    expect(datesToGenerate(series({ generatedThrough: '2026-12-03' }), TODAY)).toEqual([]);
  });

  it('after a long absence, only the most recent missed occurrence is kept', () => {
    const s = series({ startDate: '2026-11-01', generatedThrough: '2026-11-20' });
    expect(datesToGenerate(s, TODAY)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03']);
  });

  it('a missed weekly occurrence is still created', () => {
    // weekly on Mondays from 23 Nov; app last generated up to 24 Nov
    const s = series({ rule: { freq: 'weekly' }, startDate: '2026-11-23', generatedThrough: '2026-11-24' });
    expect(datesToGenerate(s, TODAY)).toEqual(['2026-11-30']);
  });

  it('a deleted series generates nothing', () => {
    expect(datesToGenerate(series({ deletedAt: '2026-12-02T00:00:00Z' }), TODAY)).toEqual([]);
  });
});

describe('buildOccurrence', () => {
  it('uses a deterministic id so duplicates are impossible', () => {
    const s = series({ template: { ...series().template, deadlineOffset: 2, subtaskTitles: ['Log temp'] } });
    const a = buildOccurrence(s, TODAY, 'x');
    const b = buildOccurrence(s, TODAY, 'y');
    expect(a.id).toBe(occurrenceId('S', TODAY));
    expect(a.id).toBe(b.id);
    expect(a.deadline).toBe('2026-12-04');
    expect(a.plannedDate).toBe(TODAY);
    expect(a.subtasks).toEqual([{ id: '2026-12-02-0', title: 'Log temp', done: false }]);
    expect(a.seriesId).toBe('S');
    expect(a.completed).toBe(false);
  });
});

describe('helpers', () => {
  it('next occurrence', () => {
    expect(nextOccurrence({ rule: { freq: 'weekly' }, startDate: '2026-11-30', endDate: null }, TODAY)).toBe('2026-12-07');
    expect(nextOccurrence({ rule: { freq: 'daily' }, startDate: TODAY, endDate: '2026-12-01' }, TODAY)).toBeNull();
  });
  it('describes rules', () => {
    expect(describeRule({ freq: 'days', daysOfWeek: [5, 1, 2, 3, 4] })).toBe('Weekdays');
    expect(describeRule({ freq: 'days', daysOfWeek: [0, 3] })).toBe('Wed, Sun');
    expect(describeRule({ freq: 'interval', interval: 3 })).toBe('Every 3 days');
  });
});
