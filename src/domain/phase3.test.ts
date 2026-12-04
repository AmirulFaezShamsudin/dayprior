import { describe, expect, it } from 'vitest';
import { makeTask } from '../test/factory';
import { csvCell, tasksToCsv } from './csv';
import { daysLeftInTrash, expiredTrashIds, trashedTasks } from './trash';

const TODAY = '2026-12-02';

describe('CSV export', () => {
  it('quotes commas, quotes and line breaks', () => {
    expect(csvCell('plain')).toBe('plain');
    expect(csvCell('a, b')).toBe('"a, b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('line1\nline2')).toBe('"line1\nline2"');
    expect(csvCell(null)).toBe('');
  });

  it('neutralises spreadsheet formulas', () => {
    expect(csvCell('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(csvCell('-5 kg')).toBe("'-5 kg");
  });

  it('exports a header plus one row per non-deleted task, with scores', () => {
    const csv = tasksToCsv(
      [
        makeTask({ title: 'Report, final', significance: 5, deadline: TODAY }),
        makeTask({ title: 'Gone', deletedAt: '2026-12-01T00:00:00Z' }),
        makeTask({ title: 'Done one', completed: true, completedAt: '2026-12-02T01:00:00Z' }),
      ],
      TODAY,
    );
    const lines = csv.replace('﻿', '').split('\r\n');
    expect(lines).toHaveLength(3);
    expect(lines[0]).toMatch(/^Title,Category,Significance/);
    expect(lines[1]).toContain('"Report, final",Work,5,Critical');
    expect(lines[1]).toContain(',25,Critical,Open,');
    expect(lines[2]).toContain('Done one');
    expect(lines[2]).toContain(',,,Done,');
    expect(csv).not.toContain('Gone');
  });
});

describe('Trash', () => {
  const now = new Date('2026-12-31T00:00:00Z');
  const old = makeTask({ id: 'old', deletedAt: '2026-11-30T00:00:00Z' }); // 31 days
  const recent = makeTask({ id: 'recent', deletedAt: '2026-12-21T00:00:00Z' }); // 10 days
  const live = makeTask({ id: 'live' });

  it('lists deleted tasks, newest first', () => {
    expect(trashedTasks([old, live, recent]).map((t) => t.id)).toEqual(['recent', 'old']);
  });

  it('expires tasks deleted more than 30 days ago', () => {
    expect(expiredTrashIds([old, recent, live], now)).toEqual(['old']);
  });

  it('counts days left', () => {
    expect(daysLeftInTrash(recent, now)).toBe(20);
    expect(daysLeftInTrash(old, now)).toBe(0);
  });
});
