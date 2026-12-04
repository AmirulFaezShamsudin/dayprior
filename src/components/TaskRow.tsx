import type { ReactNode } from 'react';
import { Check, Clock, Pin, ListChecks, Repeat } from 'lucide-react';
import { formatMinutes } from '../domain/history';
import { describeDeadline, formatShortDate } from '../domain/dates';
import { getPriority } from '../domain/priority';
import { isCarriedOver } from '../domain/today';
import { CATEGORY_LABELS, type DateKey, type Task } from '../domain/types';
import { LEVEL_STYLES, PriorityBadge } from './PriorityBadge';

interface Props {
  task: Task;
  today: DateKey;
  onToggle: (task: Task) => void;
  onOpen: (task: Task) => void;
  /** Show the category name (for lists that mix Work and Personal). */
  showCategory?: boolean;
  /** Show the planned date (for lists outside Today). */
  showPlanned?: boolean;
  /** Optional button on the right, e.g. "Today". */
  action?: ReactNode;
}

export function TaskRow({ task, today, onToggle, onOpen, showCategory, showPlanned, action }: Props) {
  const priority = getPriority(task, today);
  const done = task.completed;
  const carried = !showPlanned && isCarriedOver(task, today);
  const overdue = !done && task.deadline !== null && task.deadline < today;
  const subDone = task.subtasks.filter((s) => s.done).length;

  return (
    <li className="relative flex items-stretch border-b border-line last:border-b-0">
      {!done && <span className={`absolute inset-y-2 left-0 w-1 rounded-r ${LEVEL_STYLES[priority.level].bar}`} />}

      <button
        onClick={() => onToggle(task)}
        aria-label={done ? `Mark "${task.title}" as not done` : `Complete "${task.title}"`}
        className="flex w-14 shrink-0 items-center justify-center"
      >
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors duration-200 ${
            done ? 'border-accent bg-accent' : 'border-zinc-300 dark:border-zinc-600'
          }`}
        >
          {done && <Check size={15} strokeWidth={3} className="text-white" />}
        </span>
      </button>

      <button onClick={() => onOpen(task)} className={`min-w-0 flex-1 py-3 text-left ${action ? 'pr-2' : 'pr-4'}`}>
        <div className="flex items-start gap-1.5">
          {task.pinned && !done && <Pin size={14} className="mt-1 shrink-0 fill-current text-accent" aria-label="Pinned" />}
          <span className={`text-[16px] leading-snug ${done ? 'text-muted line-through' : ''}`}>{task.title}</span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
          {task.deadline ? (
            <span className={overdue ? 'font-medium text-red-600 dark:text-red-400' : ''}>
              {describeDeadline(task.deadline, today)}
            </span>
          ) : (
            <span>No deadline</span>
          )}
          {showCategory && <span>· {CATEGORY_LABELS[task.category]}</span>}
          {showPlanned && (
            <span>· {task.plannedDate ? `Planned ${formatShortDate(task.plannedDate)}` : 'Someday'}</span>
          )}
          {carried && task.plannedDate && (
            <span className="rounded bg-zinc-500/10 px-1.5 py-px">from {formatShortDate(task.plannedDate)}</span>
          )}
          {task.seriesId && <Repeat size={13} aria-label="Repeating task" />}
          {task.estimatedMinutes && !done && (
            <span className="inline-flex items-center gap-0.5"><Clock size={13} /> {formatMinutes(task.estimatedMinutes)}</span>
          )}
          {task.subtasks.length > 0 && (
            <span className="inline-flex items-center gap-0.5" aria-label={`${subDone} of ${task.subtasks.length} subtasks done`}>
              <ListChecks size={13} /> {subDone}/{task.subtasks.length}
            </span>
          )}
          <span className="ml-auto">
            <PriorityBadge priority={priority} muted={done} />
          </span>
        </div>
      </button>

      {action && <div className="flex shrink-0 items-center pr-3">{action}</div>}
    </li>
  );
}
