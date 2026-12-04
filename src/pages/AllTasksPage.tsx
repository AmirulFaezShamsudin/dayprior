import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Search, X } from 'lucide-react';
import { db } from '../data/db';
import { applyFilters, DEFAULT_FILTERS, type DeadlineFilter, type SortMode, type StatusFilter, type TaskFilters } from '../domain/filters';
import { PRIORITY_LABELS, type PriorityLevel } from '../domain/priority';
import { CATEGORY_LABELS, type Category, type DateKey } from '../domain/types';
import { TaskRow } from '../components/TaskRow';
import { PageHeader } from '../components/PageHeader';
import { useTaskEditor } from '../hooks/useTaskEditor';

const STATUS: { v: StatusFilter; label: string }[] = [
  { v: 'open', label: 'Open' }, { v: 'done', label: 'Done' }, { v: 'all', label: 'All' },
];
const DEADLINES: { v: DeadlineFilter; label: string }[] = [
  { v: 'any', label: 'Any deadline' }, { v: 'overdue', label: 'Overdue' }, { v: 'today', label: 'Due today' },
  { v: 'week', label: 'Within 7 days' }, { v: 'later', label: 'Later' }, { v: 'none', label: 'No deadline' },
];
const SORTS: { v: SortMode; label: string }[] = [
  { v: 'priority', label: 'Priority' }, { v: 'deadline', label: 'Deadline' }, { v: 'newest', label: 'Newest' }, { v: 'title', label: 'A–Z' },
];
const LEVELS: PriorityLevel[] = ['critical', 'high', 'medium', 'low'];

export function AllTasksPage({ today }: { today: DateKey }) {
  const tasks = useLiveQuery(() => db.tasks.toArray(), []);
  const editor = useTaskEditor(today);
  const [f, setF] = useState<TaskFilters>(DEFAULT_FILTERS);
  const list = useMemo(() => (tasks ? applyFilters(tasks, f, today) : []), [tasks, f, today]);

  const toggleIn = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const chip = (active: boolean) =>
    `h-9 shrink-0 rounded-full px-3.5 text-[14px] font-medium transition-colors ${active ? 'bg-accent text-white' : 'bg-card'}`;
  const filtered = JSON.stringify({ ...f, search: '' }) !== JSON.stringify({ ...DEFAULT_FILTERS, search: '' });

  return (
    <div className="px-4 pb-32">
      <PageHeader title="All Tasks" />

      <div className="relative mt-3">
        <Search size={18} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={f.search}
          onChange={(e) => setF({ ...f, search: e.target.value })}
          placeholder="Search titles, notes, subtasks"
          className="h-11 w-full rounded-xl bg-zinc-500/12 pr-10 pl-10 outline-none placeholder:text-muted"
        />
        {f.search && (
          <button onClick={() => setF({ ...f, search: '' })} aria-label="Clear search" className="absolute top-0 right-0 flex h-11 w-11 items-center justify-center text-muted">
            <X size={18} />
          </button>
        )}
      </div>

      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        {STATUS.map((s) => (
          <button key={s.v} onClick={() => setF({ ...f, status: s.v })} className={chip(f.status === s.v)}>{s.label}</button>
        ))}
        <span className="w-px shrink-0 bg-line" />
        {(['work', 'personal'] as Category[]).map((c) => (
          <button key={c} onClick={() => setF({ ...f, categories: toggleIn(f.categories, c) })} className={chip(f.categories.includes(c))}>
            {CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>
      <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1">
        {LEVELS.map((l) => (
          <button key={l} onClick={() => setF({ ...f, levels: toggleIn(f.levels, l) })} className={chip(f.levels.includes(l))}>
            {PRIORITY_LABELS[l]}
          </button>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Select label="Deadline" value={f.deadline} options={DEADLINES} onChange={(v) => setF({ ...f, deadline: v })} />
        <Select label="Sort by" value={f.sort} options={SORTS} onChange={(v) => setF({ ...f, sort: v })} />
      </div>

      <div className="mt-4 flex items-center justify-between px-1 text-[13px] text-muted">
        <span>{list.length} {list.length === 1 ? 'task' : 'tasks'}</span>
        {(filtered || f.search) && <button onClick={() => setF(DEFAULT_FILTERS)} className="min-h-11 text-accent">Reset filters</button>}
      </div>

      {list.length > 0 ? (
        <ul className="overflow-hidden rounded-2xl bg-card">
          {list.map((t) => (
            <TaskRow key={t.id} task={t} today={today} onToggle={editor.toggle} onOpen={editor.openEdit} showCategory showPlanned />
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl bg-card px-4 py-4 text-[15px] text-muted">No tasks match.</p>
      )}
      {editor.sheet}
    </div>
  );
}

function Select<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: { v: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <label className="flex flex-col rounded-xl bg-card px-3 py-1.5">
      <span className="text-[11px] text-muted">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className="bg-transparent text-[16px] font-medium outline-none">
        {options.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}
      </select>
    </label>
  );
}
