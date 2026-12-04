/**
 * Undo bar shown after completing or deleting a task.
 * Any component can call `showUndo(message, undoFn)`.
 */
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

interface Toast {
  id: number;
  message: string;
  undo: () => void;
}

const UndoContext = createContext<(message: string, undo: () => void) => void>(() => {});

export function useUndo() {
  return useContext(UndoContext);
}

export function UndoProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const show = useCallback((message: string, undo: () => void) => {
    window.clearTimeout(timer.current);
    const id = Date.now();
    setToast({ id, message, undo });
    timer.current = window.setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 5000);
  }, []);

  return (
    <UndoContext.Provider value={show}>
      {children}
      {toast && (
        <div
          key={toast.id}
          role="status"
          className="animate-toast-in fixed inset-x-4 z-40 mx-auto flex max-w-md items-center justify-between rounded-2xl bg-ink px-4 py-3 text-canvas shadow-lg"
          style={{ bottom: 'calc(env(safe-area-inset-bottom) + 144px)' }}
        >
          <span className="truncate pr-3 text-[15px]">{toast.message}</span>
          <button
            className="min-h-11 shrink-0 px-2 text-[15px] font-semibold text-accent"
            onClick={() => {
              toast.undo();
              setToast(null);
            }}
          >
            Undo
          </button>
        </div>
      )}
    </UndoContext.Provider>
  );
}
