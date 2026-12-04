/**
 * Task repository — the only code that reads or writes tasks.
 *
 * Every change sets `updatedAt`. Deletes are "soft" (they set `deletedAt`)
 * so they can be undone, and so a future cloud backup can see them.
 */
import { db } from './db';
import type { PlanDecision } from '../domain/planning';
import type { Category, DateKey, Significance, Subtask, Task } from '../domain/types';

export interface NewTaskInput {
  title: string;
  category: Category;
  significance: Significance;
  plannedDate: DateKey | null;
  deadline: DateKey | null;
  notes?: string;
  subtasks?: Subtask[];
  pinned?: boolean;
}

const now = () => new Date().toISOString();

function newId(): string {
  return crypto.randomUUID();
}

export const taskRepo = {
  async create(input: NewTaskInput): Promise<Task> {
    const ts = now();
    const task: Task = {
      id: newId(),
      title: input.title.trim(),
      category: input.category,
      significance: input.significance,
      plannedDate: input.plannedDate,
      originalPlannedDate: input.plannedDate,
      deadline: input.deadline,
      notes: input.notes?.trim() || undefined,
      subtasks: input.subtasks ?? [],
      pinned: input.pinned ?? false,
      pinnedAt: input.pinned ? ts : undefined,
      completed: false,
      createdAt: ts,
      updatedAt: ts,
    };
    await db.tasks.add(task);
    return task;
  },

  async update(id: string, changes: Partial<Omit<Task, 'id' | 'createdAt'>>): Promise<void> {
    await db.tasks.update(id, { ...changes, updatedAt: now() });
  },

  async setCompleted(id: string, completed: boolean): Promise<void> {
    const changes: Partial<Task> = completed
      ? { completed: true, completedAt: now(), pinned: false, pinnedAt: undefined }
      : { completed: false, completedAt: undefined };
    await this.update(id, changes);
  },

  async softDelete(id: string): Promise<void> {
    await this.update(id, { deletedAt: now() });
  },

  async restore(id: string): Promise<void> {
    await this.update(id, { deletedAt: undefined });
  },

  /** All tasks that are not deleted. */
  async listActive(): Promise<Task[]> {
    return (await db.tasks.toArray()).filter((t) => !t.deletedAt);
  },

  async get(id: string): Promise<Task | undefined> {
    return db.tasks.get(id);
  },

  async setPinned(id: string, pinned: boolean): Promise<void> {
    await this.update(id, pinned ? { pinned: true, pinnedAt: now() } : { pinned: false, pinnedAt: undefined });
  },

  /** Change only the current planned date. Deadline and original date stay. */
  async moveToDate(id: string, date: DateKey | null): Promise<void> {
    await this.update(id, { plannedDate: date });
  },

  /** Apply the Morning Planning choices in one go. */
  async applyPlan(plan: PlanDecision, today: DateKey): Promise<void> {
    await db.transaction('rw', db.tasks, async () => {
      for (const id of plan.addToToday) {
        const t = await db.tasks.get(id);
        if (t && (t.plannedDate === null || t.plannedDate > today)) await this.moveToDate(id, today);
      }
      for (const { id, date } of plan.moveLater) await this.moveToDate(id, date);
    });
  },

  /** Remove tasks for good. Only call after the user has confirmed. */
  async deletePermanently(ids: string[]): Promise<void> {
    await db.tasks.bulkDelete(ids);
  },

  /** Every task, including deleted ones (for backups). */
  async exportAll(): Promise<Task[]> {
    return db.tasks.toArray();
  },

  /**
   * Replace ALL tasks with the given ones. Runs as one transaction: if
   * anything fails, the database is left exactly as it was.
   */
  async replaceAll(tasks: Task[]): Promise<void> {
    await db.transaction('rw', db.tasks, async () => {
      await db.tasks.clear();
      await db.tasks.bulkAdd(tasks);
    });
  },
};
