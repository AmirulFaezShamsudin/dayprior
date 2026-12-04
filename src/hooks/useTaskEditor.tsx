/**
 * Shared add / edit / complete / delete behaviour, used by every page.
 *
 *   const editor = useTaskEditor(today);
 *   editor.openNew();  editor.openEdit(task);  editor.toggle(task);
 *   return <>{...}{editor.sheet}</>;
 */
import { useState } from 'react';
import { taskRepo } from '../data/taskRepo';
import type { DateKey, Task } from '../domain/types';
import { TaskSheet, type TaskDraft } from '../components/TaskSheet';
import { useUndo } from '../components/UndoToast';

export function useTaskEditor(today: DateKey) {
  const [state, setState] = useState<{ task?: Task; defaults?: Partial<TaskDraft> } | null>(null);
  const showUndo = useUndo();

  const toggle = async (task: Task) => {
    if (task.completed) {
      await taskRepo.setCompleted(task.id, false);
      return;
    }
    const before = { pinned: task.pinned, pinnedAt: task.pinnedAt };
    await taskRepo.setCompleted(task.id, true);
    showUndo(`Completed “${task.title}”`, () =>
      taskRepo.update(task.id, { completed: false, completedAt: undefined, ...before }),
    );
  };

  const save = async (draft: TaskDraft) => {
    const editing = state?.task;
    setState(null);
    const fields = {
      title: draft.title.trim(),
      category: draft.category,
      significance: draft.significance,
      plannedDate: draft.plannedDate,
      deadline: draft.deadline,
      notes: draft.notes.trim() || undefined,
      subtasks: draft.subtasks,
    };
    if (editing) {
      await taskRepo.update(editing.id, fields);
      if (draft.pinned !== editing.pinned) await taskRepo.setPinned(editing.id, draft.pinned);
    } else {
      await taskRepo.create({ ...fields, pinned: draft.pinned });
    }
  };

  const remove = async () => {
    const task = state?.task;
    if (!task) return;
    setState(null);
    await taskRepo.softDelete(task.id);
    showUndo(`Deleted “${task.title}”`, () => taskRepo.restore(task.id));
  };

  const sheet = state && (
    <TaskSheet
      key={state.task?.id ?? 'new'}
      today={today}
      task={state.task}
      defaults={state.defaults}
      onSave={save}
      onDelete={state.task ? remove : undefined}
      onClose={() => setState(null)}
    />
  );

  return {
    openNew: (defaults?: Partial<TaskDraft>) => setState({ defaults }),
    openEdit: (task: Task) => setState({ task }),
    toggle,
    sheet,
  };
}
