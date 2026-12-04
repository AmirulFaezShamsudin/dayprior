import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../data/db';
import { taskRepo } from '../data/taskRepo';
import { groupUpcoming } from '../domain/upcoming';
import { describeRule, nextOccurrence } from '../domain/recurrence';
import { addDays, formatShortDate } from '../domain/dates';
import { CATEGORY_LABELS } from '../domain/types';
import { Repeat } from 'lucide-react';
import type { DateKey, Task } from '../domain/types';
import { TaskRow } from '../components/TaskRow';
import { ListGroup, PageHeader } from '../components/PageHeader';
import { useTaskEditor } from '../hooks/useTaskEditor';
import { useUndo } from '../components/UndoToast';

export function UpcomingPage({ today }: { today: DateKey }) {
  const tasks = useLiveQuery(() => db.tasks.toArray(), []);
  const series = useLiveQuery(() => db.series.filter((s) => !s.deletedAt).toArray(), []);
  const editor = useTaskEditor(today);
  const showUndo = useUndo();
  const groups = useMemo(() => (tasks ? groupUpcoming(tasks, today) : null), [tasks, today]);
  if (!groups) return null;

  const moveToToday = async (task: Task) => {
    const previous = task.plannedDate;
    await taskRepo.moveToDate(task.id, today);
    showUndo(`Moved “${task.title}” to today`, () => taskRepo.moveToDate(task.id, previous));
  };

  const todayButton = (task: Task) =>
    task.plannedDate !== null && task.plannedDate <= today ? null : (
      <button
        onClick={() => moveToToday(task)}
        className="h-9 rounded-full bg-accent/12 px-3 text-[14px] font-medium text-accent"
        aria-label={`Move "${task.title}" to today`}
      >
        Today
      </button>
    );

  const rows = (list: Task[], opts: { planned?: boolean } = {}) =>
    list.map((t) => (
      <TaskRow key={t.id} task={t} today={today} onToggle={editor.toggle} onOpen={editor.openEdit}
        showCategory showPlanned={opts.planned} action={todayButton(t)} />
    ));

  return (
    <div className="px-4 pb-32">
      <PageHeader title="Upcoming" />
      <ListGroup title="Tomorrow" count={groups.tomorrow.length} empty="Nothing planned for tomorrow.">{rows(groups.tomorrow)}</ListGroup>
      <ListGroup title="Next 7 days" count={groups.nextSevenDays.length} empty="Nothing planned this week.">{rows(groups.nextSevenDays, { planned: true })}</ListGroup>
      <ListGroup title="Later" count={groups.later.length} empty="Nothing planned further ahead.">{rows(groups.later, { planned: true })}</ListGroup>
      <ListGroup title="Deadlines (next 14 days)" count={groups.deadlines.length} empty="No deadlines coming up.">{rows(groups.deadlines, { planned: true })}</ListGroup>
      <ListGroup title="Someday (no planned date)" count={groups.someday.length} empty="No unscheduled tasks.">{rows(groups.someday)}</ListGroup>
      {series && series.length > 0 && (
        <ListGroup title="Repeating">
          {series.map((s) => {
            const next = nextOccurrence(s, addDays(today, 2));
            return (
              <li key={s.id} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0">
                <Repeat size={18} className="shrink-0 text-muted" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px]">{s.template.title}</span>
                  <span className="text-[13px] text-muted">
                    {CATEGORY_LABELS[s.template.category]} · {describeRule(s.rule)}
                    {s.endDate ? ' · stopped' : next ? ` · then ${formatShortDate(next)}` : ''}
                  </span>
                </span>
              </li>
            );
          })}
        </ListGroup>
      )}
      {editor.sheet}
    </div>
  );
}
