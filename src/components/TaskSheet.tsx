/**
 * Bottom sheet for adding and editing a task.
 * Basic fields are visible; notes sit under "More" to keep morning entry fast.
 */
import { useEffect, useRef, useState } from 'react';
import { Check, ChevronRight, Pin, Plus, Trash2, X } from 'lucide-react';
import { addDays, formatShortDate } from '../domain/dates';
import { getPriority, PRIORITY_LABELS } from '../domain/priority';
import { CATEGORY_LABELS, SIGNIFICANCE_LABELS, type Category, type DateKey, type Significance, type Subtask, type Task } from '../domain/types';
import { LEVEL_STYLES } from './PriorityBadge';

export interface TaskDraft {
  title: string;
  category: Category;
  significance: Significance;
  plannedDate: DateKey | null;
  deadline: DateKey | null;
  notes: string;
  pinned: boolean;
  subtasks: Subtask[];
}

interface Props {
  today: DateKey;
  task?: Task; // present when editing
  /** Starting values for a new task (e.g. a category). */
  defaults?: Partial<TaskDraft>;
  onSave: (draft: TaskDraft) => void;
  onDelete?: () => void;
  onClose: () => void;
}

const LAST_KEY = 'dayprior-last-choice';

function loadLastChoice(): { category: Category; significance: Significance } {
  try {
    const raw = localStorage.getItem(LAST_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return { category: 'work', significance: 3 };
}

export function TaskSheet({ today, task, defaults, onSave, onDelete, onClose }: Props) {
  const last = loadLastChoice();
  const [draft, setDraft] = useState<TaskDraft>(() => ({
    title: task?.title ?? '',
    category: task?.category ?? last.category,
    significance: task?.significance ?? last.significance,
    plannedDate: task ? task.plannedDate : today,
    deadline: task?.deadline ?? null,
    notes: task?.notes ?? '',
    pinned: task?.pinned ?? false,
    subtasks: task?.subtasks ?? [],
    ...(task ? {} : defaults),
  }));
  const [showMore, setShowMore] = useState(!!task?.notes || (task?.subtasks.length ?? 0) > 0);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!task) titleRef.current?.focus();
  }, [task]);

  const set = <K extends keyof TaskDraft>(key: K, value: TaskDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const canSave = draft.title.trim().length > 0;
  const priority = getPriority(draft, today);

  const save = () => {
    if (!canSave) return;
    try {
      localStorage.setItem(LAST_KEY, JSON.stringify({ category: draft.category, significance: draft.significance }));
    } catch {
      /* ignore */
    }
    onSave(draft);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={task ? 'Edit task' : 'New task'}>
      <div className="animate-fade-in absolute inset-0 bg-black/40" onClick={onClose} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        className="animate-sheet-up pb-safe relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-canvas"
      >
        <div className="sticky top-0 z-10 bg-canvas px-4 pt-2">
          <div className="mx-auto mb-1 h-1.5 w-10 rounded-full bg-zinc-300 dark:bg-zinc-600" />
          <div className="flex items-center justify-between">
            <button type="button" onClick={onClose} className="min-h-11 px-1 text-[17px] text-accent">Cancel</button>
            <h2 className="text-[17px] font-semibold">{task ? 'Edit task' : 'New task'}</h2>
            <button type="submit" disabled={!canSave} className="min-h-11 px-1 text-[17px] font-semibold text-accent disabled:opacity-40">
              {task ? 'Save' : 'Add'}
            </button>
          </div>
        </div>

        <div className="space-y-4 px-4 pt-2 pb-6">
          <input
            ref={titleRef}
            value={draft.title}
            onChange={(e) => set('title', e.target.value)}
            placeholder="What needs doing?"
            enterKeyHint="done"
            maxLength={200}
            className="w-full rounded-xl bg-card px-4 py-3.5 text-[17px] outline-none placeholder:text-muted"
          />

          <Field label="Category">
            <Segmented
              options={(['work', 'personal'] as Category[]).map((c) => ({ value: c, label: CATEGORY_LABELS[c] }))}
              value={draft.category}
              onChange={(v) => set('category', v)}
            />
          </Field>

          <Field label="Significance" hint={SIGNIFICANCE_LABELS[draft.significance]}>
            <div className="grid grid-cols-5 gap-2">
              {([1, 2, 3, 4, 5] as Significance[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => set('significance', s)}
                  aria-pressed={draft.significance === s}
                  aria-label={`${s}: ${SIGNIFICANCE_LABELS[s]}`}
                  className={`h-11 rounded-xl text-[17px] font-semibold transition-colors ${
                    draft.significance === s ? 'bg-accent text-white' : 'bg-card'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </Field>

          <Field label="Planned for">
            <DateChips
              value={draft.plannedDate}
              onChange={(v) => set('plannedDate', v)}
              options={[
                { label: 'Today', value: today },
                { label: 'Tomorrow', value: addDays(today, 1) },
                { label: 'Someday', value: null },
              ]}
            />
          </Field>

          <Field label="Deadline">
            <DateChips
              value={draft.deadline}
              onChange={(v) => set('deadline', v)}
              options={[
                { label: 'None', value: null },
                { label: 'Today', value: today },
                { label: 'Tomorrow', value: addDays(today, 1) },
                { label: 'In a week', value: addDays(today, 7) },
              ]}
            />
          </Field>

          <div className="flex items-center justify-between rounded-xl bg-card px-4 py-3 text-[15px]">
            <span className="text-muted">
              Priority: {priority.urgency} × {priority.significance} =
            </span>
            <span className={`rounded-full px-2.5 py-0.5 font-semibold tabular-nums ${LEVEL_STYLES[priority.level].badge}`}>
              {priority.score} · {PRIORITY_LABELS[priority.level]}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowMore(!showMore)}
            className="flex min-h-11 items-center gap-1 text-[15px] text-muted"
            aria-expanded={showMore}
          >
            <ChevronRight size={16} className={`transition-transform ${showMore ? 'rotate-90' : ''}`} />
            More options
          </button>
          {showMore && (
            <>
              <button
                type="button"
                onClick={() => set('pinned', !draft.pinned)}
                aria-pressed={draft.pinned}
                className="flex min-h-12 w-full items-center justify-between rounded-xl bg-card px-4 text-[16px]"
              >
                <span className="flex items-center gap-2">
                  <Pin size={18} className={draft.pinned ? 'fill-current text-accent' : 'text-muted'} />
                  Pin to top of {CATEGORY_LABELS[draft.category]}
                </span>
                <span className={`h-7 w-12 rounded-full p-0.5 transition-colors ${draft.pinned ? 'bg-green-500' : 'bg-zinc-500/25'}`}>
                  <span className={`block h-6 w-6 rounded-full bg-white shadow transition-transform ${draft.pinned ? 'translate-x-5' : ''}`} />
                </span>
              </button>
              <p className="-mt-2 px-1 text-[12px] text-muted">Pinning moves the task up without changing its priority score.</p>

              <Field label="Subtasks">
                <SubtaskEditor value={draft.subtasks} onChange={(v) => set('subtasks', v)} />
              </Field>

              <Field label="Notes">
                <textarea
                  value={draft.notes}
                  onChange={(e) => set('notes', e.target.value)}
                  rows={4}
                  placeholder="Optional"
                  className="w-full rounded-xl bg-card px-4 py-3 outline-none placeholder:text-muted"
                />
              </Field>
            </>
          )}

          {task && onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-card text-[17px] text-red-600 dark:text-red-400"
            >
              <Trash2 size={18} /> Delete task
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

function SubtaskEditor({ value, onChange }: { value: Subtask[]; onChange: (v: Subtask[]) => void }) {
  const [text, setText] = useState('');
  const add = () => {
    const title = text.trim();
    if (!title) return;
    onChange([...value, { id: crypto.randomUUID(), title, done: false }]);
    setText('');
  };
  return (
    <ul className="overflow-hidden rounded-xl bg-card">
      {value.map((s) => (
        <li key={s.id} className="flex items-center border-b border-line">
          <button
            type="button"
            onClick={() => onChange(value.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)))}
            aria-label={s.done ? `Mark "${s.title}" not done` : `Mark "${s.title}" done`}
            className="flex h-12 w-12 shrink-0 items-center justify-center"
          >
            <span className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${s.done ? 'border-accent bg-accent' : 'border-zinc-300 dark:border-zinc-600'}`}>
              {s.done && <Check size={12} strokeWidth={3} className="text-white" />}
            </span>
          </button>
          <span className={`flex-1 text-[15px] ${s.done ? 'text-muted line-through' : ''}`}>{s.title}</span>
          <button
            type="button"
            onClick={() => onChange(value.filter((x) => x.id !== s.id))}
            aria-label={`Remove "${s.title}"`}
            className="flex h-12 w-12 items-center justify-center text-muted"
          >
            <X size={18} />
          </button>
        </li>
      ))}
      <li className="flex items-center">
        <Plus size={18} className="mx-[15px] shrink-0 text-muted" />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault(); // add the subtask instead of saving the whole task
              add();
            }
          }}
          onBlur={add}
          placeholder="Add a step"
          enterKeyHint="enter"
          className="h-12 flex-1 bg-transparent pr-4 outline-none placeholder:text-muted"
        />
      </li>
    </ul>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 flex justify-between px-1 text-[13px] text-muted">
        <span className="font-medium">{label}</span>
        {hint && <span>{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function Segmented<T extends string>({ options, value, onChange }: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-1 rounded-xl bg-zinc-500/12 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          className={`h-10 rounded-lg text-[15px] font-medium transition-colors ${value === o.value ? 'bg-card shadow-sm' : 'text-muted'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function DateChips({ value, onChange, options }: {
  value: DateKey | null;
  onChange: (v: DateKey | null) => void;
  options: { label: string; value: DateKey | null }[];
}) {
  const matchesPreset = options.some((o) => o.value === value);
  const chip = (active: boolean) =>
    `h-10 shrink-0 rounded-full px-3.5 text-[15px] transition-colors ${active ? 'bg-accent text-white' : 'bg-card'}`;

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.label} type="button" onClick={() => onChange(o.value)} className={chip(o.value === value)}>
          {o.label}
        </button>
      ))}
      {/* Native iOS date picker, styled as a chip */}
      <label className={`${chip(!matchesPreset)} relative flex items-center`}>
        {!matchesPreset && value ? formatShortDate(value) : 'Pick…'}
        <input
          type="date"
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value || null)}
          className="absolute inset-0 opacity-0"
          aria-label="Pick a date"
        />
      </label>
    </div>
  );
}
