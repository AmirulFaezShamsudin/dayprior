/**
 * Morning Planning: review carried-over tasks and upcoming deadlines,
 * choose what to work on today, then tap Done.
 *
 * Carried-over tasks start ticked (they stay on today's list).
 * Unticking one asks where it should go instead.
 * Due-soon tasks start unticked; ticking adds them to today.
 */
import { useMemo, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { taskRepo } from '../data/taskRepo';
import { addDays, describeDeadline, formatShortDate } from '../domain/dates';
import { getPriority } from '../domain/priority';
import { carriedOverTasks, dueSoonNotPlanned, plannedForToday } from '../domain/planning';
import { CATEGORY_LABELS, type DateKey, type Task } from '../domain/types';
import { PriorityBadge } from './PriorityBadge';

type LaterChoice = 'tomorrow' | 'week' | 'someday' | DateKey;

interface Props {
  tasks: Task[];
  today: DateKey;
  onAddNew: () => void;
  onDone: () => void;
  onClose: () => void;
}

export function MorningPlanning({ tasks, today, onAddNew, onDone, onClose }: Props) {
  // Freeze the lists when the screen opens so rows don't jump while choosing.
  const [lists] = useState(() => ({
    carried: carriedOverTasks(tasks, today),
    dueSoon: dueSoonNotPlanned(tasks, today),
  }));
  const plannedToday = useMemo(() => plannedForToday(tasks, today), [tasks, today]);

  const [keep, setKeep] = useState<Set<string>>(() => new Set(lists.carried.map((t) => t.id)));
  const [later, setLater] = useState<Record<string, LaterChoice>>({});
  const [add, setAdd] = useState<Set<string>>(() => new Set());
  const [saving, setSaving] = useState(false);

  const toggleIn = (set: Set<string>, id: string) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  };

  const resolveLater = (c: LaterChoice | undefined): DateKey | null => {
    if (!c || c === 'tomorrow') return addDays(today, 1);
    if (c === 'week') return addDays(today, 7);
    if (c === 'someday') return null;
    return c;
  };

  const finish = async () => {
    setSaving(true);
    await taskRepo.applyPlan(
      {
        addToToday: [...add],
        moveLater: lists.carried.filter((t) => !keep.has(t.id)).map((t) => ({ id: t.id, date: resolveLater(later[t.id]) })),
      },
      today,
    );
    onDone();
  };

  const todayCount = plannedToday.length + keep.size + add.size;

  return (
    <div className="animate-sheet-up fixed inset-0 z-50 overflow-y-auto bg-canvas" role="dialog" aria-modal="true" aria-label="Plan your day">
      <div className="pt-safe sticky top-0 z-10 bg-canvas/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-lg items-center justify-between px-4 pb-2">
          <button onClick={onClose} className="min-h-11 text-[17px] text-accent">Cancel</button>
          <h2 className="text-[17px] font-semibold">Plan your day</h2>
          <button onClick={finish} disabled={saving} className="min-h-11 text-[17px] font-semibold text-accent disabled:opacity-40">Done</button>
        </div>
      </div>

      <div className="pb-safe mx-auto max-w-lg px-4 pb-10">
        <p className="mt-2 rounded-2xl bg-card px-4 py-3 text-[15px]">
          <span className="font-semibold">{todayCount}</span> {todayCount === 1 ? 'task' : 'tasks'} on today’s list
          {plannedToday.length > 0 && <span className="text-muted"> ({plannedToday.length} already planned)</span>}
        </p>

        <Section title="Carried over" count={lists.carried.length} hint="Ticked tasks stay on today’s list.">
          {lists.carried.length === 0 && <Empty text="Nothing left over from earlier days." />}
          {lists.carried.map((t) => (
            <PlanRow key={t.id} task={t} today={today} checked={keep.has(t.id)} onToggle={() => setKeep(toggleIn(keep, t.id))}
              sub={`Planned ${formatShortDate(t.plannedDate!)}`}>
              {!keep.has(t.id) && (
                <LaterPicker today={today} value={later[t.id] ?? 'tomorrow'} onChange={(v) => setLater({ ...later, [t.id]: v })} />
              )}
            </PlanRow>
          ))}
        </Section>

        <Section title="Deadlines in the next 7 days" count={lists.dueSoon.length} hint="Tick to add to today.">
          {lists.dueSoon.length === 0 && <Empty text="No other deadlines this week." />}
          {lists.dueSoon.map((t) => (
            <PlanRow key={t.id} task={t} today={today} checked={add.has(t.id)} onToggle={() => setAdd(toggleIn(add, t.id))}
              sub={t.plannedDate ? `Planned ${formatShortDate(t.plannedDate)}` : 'Someday'} />
          ))}
        </Section>

        <button onClick={onAddNew} className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-card text-[17px] font-medium text-accent">
          <Plus size={20} /> Add a new task for today
        </button>
      </div>
    </div>
  );
}

function Section({ title, count, hint, children }: { title: string; count: number; hint: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <div className="px-1">
        <h3 className="text-[13px] font-semibold tracking-wide text-muted uppercase">{title} ({count})</h3>
        {count > 0 && <p className="text-[12px] text-muted">{hint}</p>}
      </div>
      <ul className="mt-2 overflow-hidden rounded-2xl bg-card">{children}</ul>
    </section>
  );
}

function Empty({ text }: { text: string }) {
  return <li className="px-4 py-4 text-[15px] text-muted">{text}</li>;
}

function PlanRow({ task, today, checked, onToggle, sub, children }: {
  task: Task; today: DateKey; checked: boolean; onToggle: () => void; sub: string; children?: React.ReactNode;
}) {
  return (
    <li className="border-b border-line last:border-b-0">
      <button onClick={onToggle} aria-pressed={checked} className="flex w-full items-start gap-3 px-4 py-3 text-left">
        <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${checked ? 'border-accent bg-accent' : 'border-zinc-300 dark:border-zinc-600'}`}>
          {checked && <Check size={15} strokeWidth={3} className="text-white" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] leading-snug">{task.title}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 text-[13px] text-muted">
            <span>{CATEGORY_LABELS[task.category]}</span>
            <span>· {task.deadline ? describeDeadline(task.deadline, today) : 'No deadline'}</span>
            <span>· {sub}</span>
            <span className="ml-auto"><PriorityBadge priority={getPriority(task, today)} /></span>
          </span>
        </span>
      </button>
      {children && <div className="px-4 pb-3 pl-13">{children}</div>}
    </li>
  );
}

function LaterPicker({ today, value, onChange }: { today: DateKey; value: LaterChoice; onChange: (v: LaterChoice) => void }) {
  const opts: { v: LaterChoice; label: string }[] = [
    { v: 'tomorrow', label: 'Tomorrow' },
    { v: 'week', label: 'Next week' },
    { v: 'someday', label: 'Someday' },
  ];
  const custom = !opts.some((o) => o.v === value);
  const chip = (active: boolean) => `h-9 rounded-full px-3 text-[14px] ${active ? 'bg-accent text-white' : 'bg-zinc-500/12'}`;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[13px] text-muted">Move to:</span>
      {opts.map((o) => (
        <button key={o.label} onClick={() => onChange(o.v)} className={chip(value === o.v)}>{o.label}</button>
      ))}
      <label className={`${chip(custom)} relative flex items-center`}>
        {custom ? formatShortDate(value) : 'Pick…'}
        <input type="date" min={addDays(today, 1)} value={custom ? value : ''} onChange={(e) => e.target.value && onChange(e.target.value)}
          className="absolute inset-0 opacity-0" aria-label="Pick a date" />
      </label>
    </div>
  );
}
