import type { Task } from '../domain/types';

let counter = 0;

/** Build a task for tests with sensible defaults. */
export function makeTask(overrides: Partial<Task> = {}): Task {
  counter += 1;
  const created = `2026-12-01T00:00:${String(counter % 60).padStart(2, '0')}.000Z`;
  return {
    id: `task-${counter}`,
    title: `Task ${counter}`,
    category: 'work',
    significance: 3,
    plannedDate: '2026-12-02',
    originalPlannedDate: '2026-12-02',
    deadline: null,
    subtasks: [],
    pinned: false,
    completed: false,
    createdAt: created,
    updatedAt: created,
    ...overrides,
  };
}
