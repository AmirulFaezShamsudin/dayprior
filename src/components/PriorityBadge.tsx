import { PRIORITY_LABELS, type PriorityInfo, type PriorityLevel } from '../domain/priority';

export const LEVEL_STYLES: Record<PriorityLevel, { bar: string; badge: string }> = {
  critical: { bar: 'bg-red-500', badge: 'bg-red-500/12 text-red-600 dark:text-red-400' },
  high: { bar: 'bg-orange-500', badge: 'bg-orange-500/12 text-orange-600 dark:text-orange-400' },
  medium: { bar: 'bg-blue-500', badge: 'bg-blue-500/12 text-blue-600 dark:text-blue-400' },
  low: { bar: 'bg-zinc-400', badge: 'bg-zinc-500/12 text-muted' },
};

/** Shows "25 · Critical" in the level's colour. */
export function PriorityBadge({ priority, muted = false }: { priority: PriorityInfo; muted?: boolean }) {
  const style = muted ? 'bg-zinc-500/10 text-muted' : LEVEL_STYLES[priority.level].badge;
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[12px] font-semibold tabular-nums ${style}`}
      aria-label={`Priority ${priority.score}, ${PRIORITY_LABELS[priority.level]}`}
    >
      {priority.score} · {PRIORITY_LABELS[priority.level]}
    </span>
  );
}
