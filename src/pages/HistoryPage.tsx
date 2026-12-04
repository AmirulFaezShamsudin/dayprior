/**
 * History: this week and this month at a glance, then each past day's
 * checklist. Completed tasks can be reopened.
 */
import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronRight, RotateCcw } from 'lucide-react';
import { db } from '../data/db';
import { taskRepo } from '../data/taskRepo';
import { addDays, formatShortDate, todayKey } from '../domain/dates';
import { dayHistory, monthSummary, weekSummary } from '../domain/history';
import { CATEGORY_LABELS, type DateKey, type Task } from '../domain/types';
import { PageHeader } from '../components/PageHeader';
import { useSettings } from '../hooks/useSettings';
import { useUndo } from '../components/UndoToast';

const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function HistoryPage({ today }: { today: DateKey }) {
  const tasks = useLiveQuery(() => db.tasks.toArray(), []);
  const logs = useLiveQuery(() => db.dayLogs.toArray(), []);
  const { timezone } = useSettings();
  const showUndo = useUndo();
  const [open, setOpen] = useState<Set<string>>(() => new Set([addDays(today, -1)]));

  const data = useMemo(() => {
    if (!tasks || !logs) return null;
    const toKey = (iso: string) => todayKey(timezone, new Date(iso));
    return {
      week: weekSummary(tasks, today, toKey),
      month: monthSummary(tasks, today, toKey),
      days: dayHistory(tasks, logs, toKey, today),
    };
  }, [tasks, logs, today, timezone]);

  if (!data) return null;
  const { week, month, days } = data;
  const max = Math.max(1, ...week.days.map((d) => d.count));
  const monthName = new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' }).format(new Date(`${month.month}-01T00:00:00Z`));

  const reopen = async (t: Task) => {
    await taskRepo.setCompleted(t.id, false);
    showUndo(`Reopened “${t.title}”`, () => taskRepo.setCompleted(t.id, true));
  };

  const toggleDay = (d: string) => {
    const next = new Set(open);
    if (next.has(d)) next.delete(d);
    else next.add(d);
    setOpen(next);
  };

  return (
    <div className="px-4 pb-32">
      <PageHeader title="History" />

      <section className="mt-4 rounded-2xl bg-card p-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[15px] font-semibold">This week</h2>
          <span className="text-[13px] text-muted">{compare(week.total, week.previousTotal, 'last week')}</span>
        </div>
        <p className="mt-1 text-[28px] leading-none font-bold tabular-nums">
          {week.total} <span className="text-[15px] font-normal text-muted">done</span>
        </p>
        <div className="mt-4 grid h-20 grid-cols-7 items-end gap-2" aria-hidden="true">
          {week.days.map((d, i) => (
            <div key={d.date} className="flex h-full flex-col items-center justify-end gap-1">
              <span className="text-[11px] text-muted tabular-nums">{d.count || ''}</span>
              <div
                className={`w-full rounded-md ${d.date === today ? 'bg-accent' : 'bg-accent/40'}`}
                style={{ height: `${Math.max(4, (d.count / max) * 48)}px`, opacity: d.date > today ? 0.25 : 1 }}
              />
              <span className={`text-[11px] ${d.date === today ? 'font-semibold text-accent' : 'text-muted'}`}>{DAY_LETTERS[i]}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[13px] text-muted">
          Work {week.byCategory.work} · Personal {week.byCategory.personal}
        </p>
        <p className="sr-only">{week.days.map((d) => `${formatShortDate(d.date)}: ${d.count}`).join(', ')}</p>
      </section>

      <section className="mt-3 rounded-2xl bg-card p-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[15px] font-semibold">{monthName}</h2>
          <span className="text-[13px] text-muted">{compare(month.total, month.previousTotal, 'last month')}</span>
        </div>
        <dl className="mt-2 grid grid-cols-4 text-center">
          <Stat label="Done" value={month.total} />
          <Stat label="Work" value={month.byCategory.work} />
          <Stat label="Personal" value={month.byCategory.personal} />
          <Stat label="Active days" value={month.activeDays} />
        </dl>
      </section>

      <h2 className="mt-6 px-1 text-[13px] font-semibold tracking-wide text-muted uppercase">Daily checklists</h2>
      {days.length === 0 && (
        <p className="mt-2 rounded-2xl bg-card px-4 py-4 text-[15px] text-muted">Completed tasks will appear here.</p>
      )}
      <div className="mt-2 space-y-3">
        {days.map((d) => {
          const isOpen = open.has(d.date);
          const label = d.date === today ? 'Today' : d.date === addDays(today, -1) ? 'Yesterday' : formatShortDate(d.date);
          return (
            <section key={d.date} className="overflow-hidden rounded-2xl bg-card">
              <button onClick={() => toggleDay(d.date)} aria-expanded={isOpen} className="flex min-h-12 w-full items-center gap-2 px-4 text-left">
                <ChevronRight size={16} className={`text-muted transition-transform ${isOpen ? 'rotate-90' : ''}`} />
                <span className="flex-1 text-[16px] font-medium">{label}</span>
                <span className="text-[14px] text-muted tabular-nums">
                  {d.planned !== null ? `${d.completed.length} of ${d.planned} done` : `${d.completed.length} done`}
                </span>
              </button>
              {isOpen && (
                <ul className="border-t border-line">
                  {d.completed.map((t) => (
                    <li key={t.id} className="flex items-center border-b border-line last:border-b-0">
                      <span className="w-10 shrink-0 text-center text-accent">✓</span>
                      <span className="min-w-0 flex-1 py-2.5">
                        <span className="block truncate text-[15px]">{t.title}</span>
                        <span className="text-[12px] text-muted">
                          {CATEGORY_LABELS[t.category]} · {timeOf(t.completedAt!, timezone)}
                        </span>
                      </span>
                      <button onClick={() => reopen(t)} aria-label={`Reopen "${t.title}"`} className="flex h-11 w-11 items-center justify-center text-accent">
                        <RotateCcw size={18} />
                      </button>
                    </li>
                  ))}
                  {d.notDone.map((t) => (
                    <li key={t.id} className="flex items-center border-b border-line last:border-b-0">
                      <span className="w-10 shrink-0 text-center text-muted">○</span>
                      <span className="min-w-0 flex-1 py-2.5">
                        <span className="block truncate text-[15px] text-muted">{t.title}</span>
                        <span className="text-[12px] text-muted">
                          {t.completed ? `Done later, ${formatShortDate(todayKey(timezone, new Date(t.completedAt!)))}` : 'Not done'}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function compare(now: number, before: number, label: string): string {
  if (before === 0) return now === 0 ? '' : `none ${label}`;
  const diff = now - before;
  return diff === 0 ? `same as ${label}` : `${diff > 0 ? '+' : ''}${diff} vs ${label}`;
}

function timeOf(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone }).format(new Date(iso));
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dd className="text-[20px] font-semibold tabular-nums">{value}</dd>
      <dt className="text-[12px] text-muted">{label}</dt>
    </div>
  );
}
