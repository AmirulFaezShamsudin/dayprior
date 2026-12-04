/**
 * Trash: deleted tasks kept for 30 days. Restore, or delete permanently
 * (always confirmed first, because it cannot be undone).
 */
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, RotateCcw, Trash2 } from 'lucide-react';
import { db } from '../data/db';
import { taskRepo } from '../data/taskRepo';
import { daysLeftInTrash, TRASH_DAYS, trashedTasks } from '../domain/trash';
import { CATEGORY_LABELS } from '../domain/types';

export function TrashView({ onBack }: { onBack: () => void }) {
  const all = useLiveQuery(() => db.tasks.toArray(), []);
  const trash = all ? trashedTasks(all) : [];

  const deleteOne = async (id: string, title: string) => {
    if (window.confirm(`Delete “${title}” permanently?\n\nThis cannot be undone.`)) {
      await taskRepo.deletePermanently([id]);
    }
  };

  const emptyTrash = async () => {
    if (window.confirm(`Permanently delete all ${trash.length} tasks in the Trash?\n\nThis cannot be undone.`)) {
      await taskRepo.deletePermanently(trash.map((t) => t.id));
    }
  };

  return (
    <div className="px-4 pb-32">
      <header className="pt-safe flex items-center justify-between">
        <button onClick={onBack} className="-ml-2 flex min-h-11 items-center text-[17px] text-accent">
          <ChevronLeft size={24} /> Settings
        </button>
        {trash.length > 0 && (
          <button onClick={emptyTrash} className="min-h-11 text-[17px] text-red-600 dark:text-red-400">Empty</button>
        )}
      </header>
      <h1 className="mt-1 text-[28px] font-bold">Trash</h1>
      <p className="mt-1 text-[14px] text-muted">Deleted tasks are removed permanently after {TRASH_DAYS} days.</p>

      {trash.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-card px-4 py-4 text-[15px] text-muted">The Trash is empty.</p>
      ) : (
        <ul className="mt-6 overflow-hidden rounded-2xl bg-card">
          {trash.map((t) => (
            <li key={t.id} className="flex items-center border-b border-line last:border-b-0">
              <div className="min-w-0 flex-1 py-3 pl-4">
                <p className="truncate text-[16px]">{t.title}</p>
                <p className="text-[13px] text-muted">
                  {CATEGORY_LABELS[t.category]} · {daysLeftInTrash(t)} days left
                </p>
              </div>
              <button onClick={() => taskRepo.restore(t.id)} aria-label={`Restore "${t.title}"`} className="flex h-12 w-12 items-center justify-center text-accent">
                <RotateCcw size={20} />
              </button>
              <button onClick={() => deleteOne(t.id, t.title)} aria-label={`Delete "${t.title}" permanently`} className="mr-1 flex h-12 w-12 items-center justify-center text-red-600 dark:text-red-400">
                <Trash2 size={20} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
