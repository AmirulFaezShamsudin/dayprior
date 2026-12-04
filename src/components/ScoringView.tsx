/**
 * Settings → Priority scoring: change urgency weights, significance weights
 * and the score thresholds for each priority level.
 */
import { useState } from 'react';
import { ChevronLeft, Minus, Plus } from 'lucide-react';
import { DEFAULT_SCORING, validateScoring, type ScoringConfig } from '../domain/priority';
import { SIGNIFICANCE_LABELS, type Significance } from '../domain/types';
import { useSettings } from '../hooks/useSettings';

const URGENCY_ROWS: { key: keyof ScoringConfig['urgency']; label: string }[] = [
  { key: 'overdue', label: 'Overdue' },
  { key: 'today', label: 'Due today' },
  { key: 'tomorrow', label: 'Due tomorrow' },
  { key: 'days2to3', label: 'Due in 2–3 days' },
  { key: 'days4to7', label: 'Due in 4–7 days' },
  { key: 'later', label: 'Due in more than 7 days' },
  { key: 'none', label: 'No deadline' },
];

const THRESHOLD_ROWS: { key: keyof ScoringConfig['thresholds']; label: string; color: string }[] = [
  { key: 'critical', label: 'Critical from', color: 'text-red-600 dark:text-red-400' },
  { key: 'high', label: 'High from', color: 'text-orange-600 dark:text-orange-400' },
  { key: 'medium', label: 'Medium from', color: 'text-blue-600 dark:text-blue-400' },
];

export function ScoringView({ onBack }: { onBack: () => void }) {
  const { scoring, update } = useSettings();
  const [draft, setDraft] = useState<ScoringConfig>(scoring);
  const error = validateScoring(draft);
  const changed = JSON.stringify(draft) !== JSON.stringify(scoring);
  const isDefault = JSON.stringify(draft) === JSON.stringify(DEFAULT_SCORING);

  const setUrgency = (k: keyof ScoringConfig['urgency'], v: number) => setDraft({ ...draft, urgency: { ...draft.urgency, [k]: v } });
  const setSig = (k: Significance, v: number) => setDraft({ ...draft, significance: { ...draft.significance, [k]: v } });
  const setThreshold = (k: keyof ScoringConfig['thresholds'], v: number) => setDraft({ ...draft, thresholds: { ...draft.thresholds, [k]: v } });

  return (
    <div className="px-4 pb-32">
      <header className="pt-safe flex items-center justify-between">
        <button onClick={onBack} className="-ml-2 flex min-h-11 items-center text-[17px] text-accent">
          <ChevronLeft size={24} /> Settings
        </button>
        <button
          onClick={() => update({ scoring: draft })}
          disabled={!changed || !!error}
          className="min-h-11 text-[17px] font-semibold text-accent disabled:opacity-40"
        >
          Save
        </button>
      </header>
      <h1 className="mt-1 text-[28px] font-bold">Priority scoring</h1>
      <p className="mt-1 text-[14px] text-muted">Score = urgency × significance. Changes apply to every task straight away after saving.</p>

      <Group title="Urgency (by deadline)">
        {URGENCY_ROWS.map((r) => (
          <Stepper key={r.key} label={r.label} value={draft.urgency[r.key]} onChange={(v) => setUrgency(r.key, v)} />
        ))}
      </Group>

      <Group title="Significance">
        {([5, 4, 3, 2, 1] as Significance[]).map((s) => (
          <Stepper key={s} label={`${s} · ${SIGNIFICANCE_LABELS[s]}`} value={draft.significance[s]} onChange={(v) => setSig(s, v)} />
        ))}
      </Group>

      <Group title="Priority levels (minimum score)">
        {THRESHOLD_ROWS.map((r) => (
          <Stepper key={r.key} label={r.label} labelClass={r.color} value={draft.thresholds[r.key]} onChange={(v) => setThreshold(r.key, v)} />
        ))}
        <div className="flex min-h-12 items-center px-4 text-[15px] text-muted">Anything lower is Low.</div>
      </Group>

      {error && <p role="alert" className="mt-3 rounded-xl bg-red-500/12 px-4 py-3 text-[15px] text-red-700 dark:text-red-400">{error}</p>}
      {changed && !error && <p className="mt-3 px-1 text-[13px] text-muted">Tap Save to apply.</p>}

      <button
        onClick={() => setDraft(DEFAULT_SCORING)}
        disabled={isDefault}
        className="mt-6 min-h-12 w-full rounded-xl bg-card text-[17px] text-accent disabled:opacity-40"
      >
        Reset to defaults
      </button>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="px-1 text-[13px] font-semibold tracking-wide text-muted uppercase">{title}</h2>
      <div className="mt-2 overflow-hidden rounded-2xl bg-card">{children}</div>
    </section>
  );
}

function Stepper({ label, value, onChange, labelClass = '' }: {
  label: string; value: number; onChange: (v: number) => void; labelClass?: string;
}) {
  const btn = 'flex h-9 w-9 items-center justify-center rounded-full bg-zinc-500/12 disabled:opacity-30';
  return (
    <div className="flex min-h-12 items-center justify-between border-b border-line px-4 last:border-b-0">
      <span className={`text-[16px] ${labelClass}`}>{label}</span>
      <span className="flex items-center gap-3">
        <button className={btn} onClick={() => onChange(value - 1)} disabled={value <= 0} aria-label={`Decrease ${label}`}><Minus size={16} /></button>
        <span className="w-7 text-center text-[17px] font-semibold tabular-nums">{value}</span>
        <button className={btn} onClick={() => onChange(value + 1)} disabled={value >= 100} aria-label={`Increase ${label}`}><Plus size={16} /></button>
      </span>
    </div>
  );
}
