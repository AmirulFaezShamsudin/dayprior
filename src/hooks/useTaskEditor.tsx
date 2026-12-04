/**
 * Shared add / edit / complete / delete behaviour, used by every page.
 *
 *   const editor = useTaskEditor(today);
 *   editor.openNew();  editor.openEdit(task);  editor.toggle(task);
 *   return <>{...}{editor.sheet}</>;
 */
import { useState } from 'react';
import { taskRepo } from '../data/taskRepo';
import { seriesRepo } from '../data/seriesRepo';
import { daysBetween } from '../domain/dates';
import type { Series, SeriesTemplate } from '../domain/recurrence';
import type { DateKey, Task } from '../domain/types';
import { TaskSheet, type TaskDraft } from '../components/TaskSheet';
import { useUndo } from '../components/UndoToast';

interface SheetState {
  task?: Task;
  series?: Series;
  defaults?: Partial<TaskDraft>;
}

function templateFrom(draft: TaskDraft, start: DateKey): SeriesTemplate {
  return {
    title: draft.title.trim(),
    category: draft.category,
    significance: draft.significance,
    notes: draft.notes.trim() || undefined,
    subtaskTitles: draft.subtasks.map((s) => s.title),
    estimatedMinutes: draft.estimatedMinutes ?? undefined,
    deadlineOffset: draft.deadline ? Math.max(0, daysBetween(start, draft.deadline)) : null,
  };
}

export function useTaskEditor(today: DateKey) {
  const [state, setState] = useState<SheetState | null>(null);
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
    const { task: editing, series } = state ?? {};
    setState(null);
    const fields = {
      title: draft.title.trim(),
      category: draft.category,
      significance: draft.significance,
      plannedDate: draft.plannedDate,
      deadline: draft.deadline,
      notes: draft.notes.trim() || undefined,
      subtasks: draft.subtasks,
      estimatedMinutes: draft.estimatedMinutes ?? undefined,
    };

    // New repeating task → create a series; it generates the copies.
    if (!editing && draft.repeat) {
      const start = draft.plannedDate ?? today;
      await seriesRepo.create(templateFrom(draft, start), draft.repeat, start, today);
      return;
    }

    if (!editing) {
      await taskRepo.create({ ...fields, pinned: draft.pinned });
      return;
    }

    await taskRepo.update(editing.id, fields);
    if (draft.pinned !== editing.pinned) await taskRepo.setPinned(editing.id, draft.pinned);

    // Editing a copy of a repeating task
    if (editing.seriesId && editing.occurrenceDate && series) {
      const from = editing.occurrenceDate;
      if (!draft.repeat) {
        if (!series.endDate) await seriesRepo.stopAfter(series.id, from);
      } else {
        const template = templateFrom(draft, editing.plannedDate ?? from);
        const changed =
          JSON.stringify(template) !== JSON.stringify(series.template) ||
          JSON.stringify(draft.repeat) !== JSON.stringify(series.rule) ||
          !!series.endDate;
        if (changed) await seriesRepo.updateFrom(series.id, from, template, draft.repeat, today);
      }
      return;
    }

    // Turning an ordinary open task into a repeating one: the series takes
    // over, starting from this task's planned date.
    if (draft.repeat && !editing.completed) {
      const start = draft.plannedDate ?? today;
      await taskRepo.deletePermanently([editing.id]);
      await seriesRepo.create(templateFrom(draft, start), draft.repeat, start, today);
    }
  };

  const remove = async () => {
    const task = state?.task;
    if (!task) return;
    setState(null);
    await taskRepo.softDelete(task.id);
    showUndo(`Deleted “${task.title}”`, () => taskRepo.restore(task.id));
  };

  const openEdit = async (task: Task) => {
    const series = task.seriesId ? await seriesRepo.get(task.seriesId) : undefined;
    setState({ task, series });
  };

  const sheet = state && (
    <TaskSheet
      key={state.task?.id ?? 'new'}
      today={today}
      task={state.task}
      series={state.series}
      defaults={state.defaults}
      onSave={save}
      onDelete={state.task ? remove : undefined}
      onClose={() => setState(null)}
    />
  );

  return {
    openNew: (defaults?: Partial<TaskDraft>) => setState({ defaults }),
    openEdit: (task: Task) => void openEdit(task),
    toggle,
    sheet,
  };
}
