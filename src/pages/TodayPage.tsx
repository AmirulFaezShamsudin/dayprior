import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, Sunrise } from 'lucide-react';
import { db } from '../data/db';
import { historyRepo } from '../data/historyRepo';
import { formatMinutes } from '../domain/history';
import { formatLongDate, todayKey } from '../domain/dates';
import { carriedOverTasks, dueSoonNotPlanned } from '../domain/planning';
import { buildToday } from '../domain/today';
import type { DateKey } from '../domain/types';
import { TaskSection } from '../components/TaskSection';
import { MorningPlanning } from '../components/MorningPlanning';
import { useTaskEditor } from '../hooks/useTaskEditor';
import { useLocalFlag } from '../hooks/useLocalFlag';
import { useSettings } from '../hooks/useSettings';


export function TodayPage({ today }: { today: DateKey }) {
  // Live query: re-runs automatically whenever the tasks table changes.
  const tasks = useLiveQuery(() => db.tasks.toArray(), []);
  const editor = useTaskEditor(today);
  const { timezone } = useSettings();
  const [planning, setPlanning] = useState(false);
  const [plannedToday, setPlannedToday] = useLocalFlag(`planned-${today}`, false);

  const view = useMemo(
    () => (tasks ? buildToday(tasks, today, (iso) => todayKey(timezone, new Date(iso))) : null),
    [tasks, today, timezone],
  );
  const toReview = useMemo(
    () => (tasks ? carriedOverTasks(tasks, today).length + dueSoonNotPlanned(tasks, today).length : 0),
    [tasks, today],
  );

  // Save a snapshot of today's checklist for History.
  useEffect(() => {
    if (!view) return;
    const list = [...view.byCategory.work, ...view.byCategory.personal];
    void historyRepo.saveDayLog({
      date: today,
      plannedIds: list.map((t) => t.id).sort(),
      completedIds: list.filter((t) => t.completed).map((t) => t.id).sort(),
    });
  }, [view, today]);

  if (!view || !tasks) return null; // first load, usually instant

  const { summary, byCategory } = view;
  const pct = Math.round(summary.progress * 100);
  const minutesLeft = [...byCategory.work, ...byCategory.personal]
    .filter((t) => !t.completed)
    .reduce((sum, t) => sum + (t.estimatedMinutes ?? 0), 0);
  // "Wednesday, 2 December 2026" → "Wednesday" + "2 December 2026"
  const [weekday, dateOnly] = formatLongDate(today).split(', ');

  return (
    <div className="px-4 pb-32">
      <header className="pt-safe flex items-end justify-between">
        <div>
          <p className="mt-2 text-[13px] font-semibold tracking-wide text-accent uppercase">{weekday}</p>
          <h1 className="text-[28px] leading-tight font-bold">{dateOnly}</h1>
        </div>
        {plannedToday && (
          <button onClick={() => setPlanning(true)} className="flex min-h-11 items-center gap-1 text-[15px] text-accent" aria-label="Plan my day again">
            <Sunrise size={18} /> Plan
          </button>
        )}
      </header>

      {!plannedToday && (
        <button
          onClick={() => setPlanning(true)}
          className="mt-4 flex w-full items-center gap-3 rounded-2xl bg-accent px-4 py-3.5 text-left text-white active:opacity-90"
        >
          <Sunrise size={24} className="shrink-0" />
          <span className="flex-1">
            <span className="block text-[17px] font-semibold">Plan my day</span>
            <span className="block text-[13px] opacity-90">
              {toReview > 0 ? `${toReview} ${toReview === 1 ? 'task' : 'tasks'} to review` : 'Review and add today’s tasks'}
            </span>
          </span>
        </button>
      )}

      <div className="mt-4 rounded-2xl bg-card p-4">
        <div className="flex items-baseline justify-between">
          <span className="text-[15px] font-medium">
            {summary.total === 0 ? 'Nothing planned yet' : `${summary.completed} of ${summary.total} done`}
          </span>
          {summary.total > 0 && <span className="text-[15px] text-muted tabular-nums">{pct}%</span>}
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-500/15" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
        <dl className="mt-3 grid grid-cols-4 text-center">
          <Stat label="Planned" value={summary.total} />
          <Stat label="Done" value={summary.completed} />
          <Stat label="Left" value={summary.remaining} />
          <Stat label="Overdue" value={summary.overdue} danger={summary.overdue > 0} />
        </dl>
        {minutesLeft > 0 && (
          <p className="mt-3 border-t border-line pt-2 text-center text-[13px] text-muted">
            Estimated time left: <span className="font-semibold text-ink">{formatMinutes(minutesLeft)}</span>
          </p>
        )}
      </div>

      <TaskSection category="work" tasks={byCategory.work} today={today} onToggle={editor.toggle} onOpen={editor.openEdit} />
      <TaskSection category="personal" tasks={byCategory.personal} today={today} onToggle={editor.toggle} onOpen={editor.openEdit} />

      <button
        onClick={() => editor.openNew()}
        aria-label="Add task"
        className="fixed right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-white shadow-lg shadow-blue-600/30 transition-transform active:scale-95"
        style={{ bottom: 'calc(env(safe-area-inset-bottom) + 76px)' }}
      >
        <Plus size={28} strokeWidth={2.5} />
      </button>

      {planning && (
        <MorningPlanning
          tasks={tasks}
          today={today}
          onAddNew={() => editor.openNew({ plannedDate: today })}
          onClose={() => setPlanning(false)}
          onDone={() => {
            setPlanning(false);
            setPlannedToday(true);
          }}
        />
      )}
      {editor.sheet}
    </div>
  );
}

function Stat({ label, value, danger = false }: { label: string; value: number; danger?: boolean }) {
  return (
    <div>
      <dd className={`text-[20px] font-semibold tabular-nums ${danger ? 'text-red-600 dark:text-red-400' : ''}`}>{value}</dd>
      <dt className="text-[12px] text-muted">{label}</dt>
    </div>
  );
}
