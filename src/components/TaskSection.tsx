import { ChevronRight } from 'lucide-react';
import { useLocalFlag } from '../hooks/useLocalFlag';
import { CATEGORY_LABELS, type Category, type DateKey, type Task } from '../domain/types';
import { TaskRow } from './TaskRow';

interface Props {
  category: Category;
  tasks: Task[]; // already sorted
  today: DateKey;
  onToggle: (task: Task) => void;
  onOpen: (task: Task) => void;
}

export function TaskSection({ category, tasks, today, onToggle, onOpen }: Props) {
  const [open, setOpen] = useLocalFlag(`section-open-${category}`, true);
  const [showDone, setShowDone] = useLocalFlag(`section-done-${category}`, false);
  const active = tasks.filter((t) => !t.completed);
  const done = tasks.filter((t) => t.completed);

  return (
    <section className="mt-6">
      <button
        onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full items-center gap-1 px-1 text-left"
        aria-expanded={open}
      >
        <ChevronRight size={18} className={`text-muted transition-transform duration-200 ${open ? 'rotate-90' : ''}`} />
        <h2 className="text-[13px] font-semibold tracking-wide text-muted uppercase">{CATEGORY_LABELS[category]}</h2>
        <span className="ml-auto text-[13px] text-muted">
          {active.length === 0 && done.length > 0 ? 'All done' : `${active.length} left`}
        </span>
      </button>

      {open && (
        <div className="animate-fade-in">
          {active.length > 0 ? (
            <ul className="overflow-hidden rounded-2xl bg-card">
              {active.map((t) => (
                <TaskRow key={t.id} task={t} today={today} onToggle={onToggle} onOpen={onOpen} />
              ))}
            </ul>
          ) : (
            <p className="rounded-2xl bg-card px-4 py-4 text-[15px] text-muted">
              {done.length > 0 ? 'Everything here is done.' : `No ${CATEGORY_LABELS[category].toLowerCase()} tasks for today.`}
            </p>
          )}

          {done.length > 0 && (
            <>
              <button
                onClick={() => setShowDone(!showDone)}
                className="flex min-h-11 items-center gap-1 px-1 text-[14px] text-muted"
                aria-expanded={showDone}
              >
                <ChevronRight size={16} className={`transition-transform duration-200 ${showDone ? 'rotate-90' : ''}`} />
                Completed ({done.length})
              </button>
              {showDone && (
                <ul className="animate-fade-in overflow-hidden rounded-2xl bg-card">
                  {done.map((t) => (
                    <TaskRow key={t.id} task={t} today={today} onToggle={onToggle} onOpen={onOpen} />
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
