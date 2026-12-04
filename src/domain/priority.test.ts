import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, todayKey } from './dates';
import { classifyScore, DEFAULT_SCORING, getActiveScoring, getPriority, priorityScore, setActiveScoring, urgencyScore, validateScoring } from './priority';

const TODAY = '2026-12-02';

describe('urgencyScore', () => {
  it.each([
    ['overdue by many days', addDays(TODAY, -10), 6],
    ['overdue by 1 day', addDays(TODAY, -1), 6],
    ['due today', TODAY, 5],
    ['due tomorrow', addDays(TODAY, 1), 4],
    ['due in 2 days', addDays(TODAY, 2), 3],
    ['due in 3 days', addDays(TODAY, 3), 3],
    ['due in 4 days', addDays(TODAY, 4), 2],
    ['due in 7 days', addDays(TODAY, 7), 2],
    ['due in 8 days', addDays(TODAY, 8), 1],
    ['due in 60 days', addDays(TODAY, 60), 1],
  ])('%s → %i', (_label, deadline, expected) => {
    expect(urgencyScore(deadline, TODAY)).toBe(expected);
  });

  it('no deadline → 1', () => {
    expect(urgencyScore(null, TODAY)).toBe(1);
  });

  it('works across month and year boundaries', () => {
    expect(urgencyScore('2027-01-01', '2026-12-31')).toBe(4);
    expect(urgencyScore('2026-12-01', '2026-11-30')).toBe(4);
    expect(urgencyScore('2026-12-31', '2027-01-01')).toBe(6);
  });
});

describe('priorityScore and classification', () => {
  it('multiplies urgency by significance', () => {
    expect(priorityScore({ deadline: TODAY, significance: 5 }, TODAY)).toBe(25);
    expect(priorityScore({ deadline: addDays(TODAY, -3), significance: 5 }, TODAY)).toBe(30);
    expect(priorityScore({ deadline: null, significance: 1 }, TODAY)).toBe(1);
    expect(priorityScore({ deadline: addDays(TODAY, 2), significance: 4 }, TODAY)).toBe(12);
  });

  it.each([
    [30, 'critical'], [20, 'critical'],
    [19, 'high'], [18, 'high'], [12, 'high'],
    [11, 'medium'], [10, 'medium'], [6, 'medium'],
    [5, 'low'], [1, 'low'],
  ])('score %i → %s', (score, level) => {
    expect(classifyScore(score)).toBe(level);
  });

  it('a critical task without a deadline is classified Low (approved spec)', () => {
    expect(getPriority({ deadline: null, significance: 5 }, TODAY)).toEqual({
      urgency: 1, significance: 5, score: 5, level: 'low',
    });
  });

  it('changing the deadline changes the score', () => {
    const task = { deadline: addDays(TODAY, 10), significance: 4 as const };
    expect(priorityScore(task, TODAY)).toBe(4);
    expect(priorityScore({ ...task, deadline: addDays(TODAY, 1) }, TODAY)).toBe(16);
  });

  it('changing significance changes the score', () => {
    const task = { deadline: TODAY, significance: 2 as const };
    expect(priorityScore(task, TODAY)).toBe(10);
    expect(priorityScore({ ...task, significance: 4 }, TODAY)).toBe(20);
  });

  it('the calendar date changing raises urgency for the same task', () => {
    const task = { deadline: '2026-12-05', significance: 3 as const };
    expect(priorityScore(task, '2026-12-02')).toBe(9); // 3 days → 3
    expect(priorityScore(task, '2026-12-04')).toBe(12); // tomorrow → 4
    expect(priorityScore(task, '2026-12-05')).toBe(15); // today → 5
    expect(priorityScore(task, '2026-12-06')).toBe(18); // overdue → 6
  });
});

describe('dates', () => {
  it('uses calendar days in Kuala Lumpur, not elapsed hours', () => {
    // 2 Dec 23:30 in KL is 15:30 UTC on 2 Dec
    expect(todayKey('Asia/Kuala_Lumpur', new Date('2026-12-02T15:30:00Z'))).toBe('2026-12-02');
    // 3 Dec 00:10 in KL is still 2 Dec in UTC
    expect(todayKey('Asia/Kuala_Lumpur', new Date('2026-12-02T16:10:00Z'))).toBe('2026-12-03');
  });

  it('a task due "tomorrow" late at night is still urgency 4', () => {
    const lateNight = todayKey('Asia/Kuala_Lumpur', new Date('2026-12-02T15:59:00Z')); // 23:59 KL
    expect(urgencyScore('2026-12-03', lateNight)).toBe(4);
  });

  it('daysBetween counts calendar days', () => {
    expect(daysBetween('2026-12-02', '2026-12-09')).toBe(7);
    expect(daysBetween('2026-12-09', '2026-12-02')).toBe(-7);
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2); // leap year
  });
});

describe('custom scoring', () => {
  const custom = {
    ...DEFAULT_SCORING,
    urgency: { ...DEFAULT_SCORING.urgency, none: 2, overdue: 8 },
    thresholds: { critical: 25, high: 15, medium: 8 },
  };

  it('uses custom urgency weights', () => {
    expect(urgencyScore(null, TODAY, custom)).toBe(2);
    expect(priorityScore({ deadline: null, significance: 5 }, TODAY, custom)).toBe(10);
    expect(priorityScore({ deadline: addDays(TODAY, -1), significance: 4 }, TODAY, custom)).toBe(32);
  });

  it('uses custom thresholds', () => {
    expect(classifyScore(20, custom)).toBe('high');
    expect(classifyScore(25, custom)).toBe('critical');
    expect(classifyScore(7, custom)).toBe('low');
  });

  it('uses custom significance weights', () => {
    const c = { ...DEFAULT_SCORING, significance: { 1: 1, 2: 2, 3: 3, 4: 5, 5: 8 } as const };
    expect(getPriority({ deadline: TODAY, significance: 5 }, TODAY, c).score).toBe(40);
  });

  it('defaults are unchanged and valid', () => {
    expect(validateScoring(DEFAULT_SCORING)).toBeNull();
    expect(getActiveScoring()).toEqual(DEFAULT_SCORING);
  });

  it('rejects thresholds in the wrong order', () => {
    expect(validateScoring({ ...DEFAULT_SCORING, thresholds: { critical: 10, high: 12, medium: 6 } })).toMatch(/Critical > High/);
  });

  it('the active config changes every calculation, and can be reset', () => {
    setActiveScoring(custom);
    expect(urgencyScore(null, TODAY)).toBe(2);
    setActiveScoring(DEFAULT_SCORING);
    expect(urgencyScore(null, TODAY)).toBe(1);
  });
});
