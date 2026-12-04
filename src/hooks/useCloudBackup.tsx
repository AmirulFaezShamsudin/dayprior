/**
 * Cloud backup manager.
 *
 * When signed in and "Automatic backup" is on, every change on this phone is
 * copied to Supabase about 10 seconds later (and immediately when the app goes
 * to the background). It is one-way: this phone → cloud. "Restore from cloud"
 * copies the other way, only when you ask.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../data/db';
import { backupRepo } from '../data/backupRepo';
import * as cloud from '../data/cloud';
import { validateBackup } from '../domain/backup';
import { fromRows, type MirrorPlan } from '../domain/cloudSync';

export interface CloudState {
  configured: boolean;
  email: string | null;
  auto: boolean;
  running: boolean;
  lastBackupAt: string | null;
  error: string | null;
  blocked: MirrorPlan['blocked'];
}

interface Ctx extends CloudState {
  setAuto: (v: boolean) => void;
  sendCode: (email: string) => Promise<void>;
  verifyCode: (email: string, code: string) => Promise<void>;
  signOut: () => Promise<void>;
  backupNow: (force?: boolean) => Promise<void>;
  /** Returns a message describing the result. */
  restoreFromCloud: () => Promise<string>;
}

const CloudContext = createContext<Ctx | null>(null);
export function useCloud(): Ctx {
  const c = useContext(CloudContext);
  if (!c) throw new Error('useCloud outside CloudProvider');
  return c;
}

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* ignore */
  }
};

function friendly(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (!navigator.onLine) return 'You are offline. Backup will run when you are back online.';
  if (/fetch|network/i.test(msg)) return 'Could not reach the cloud. Will try again later.';
  if (/token|otp|expired|invalid/i.test(msg)) return 'That code is wrong or has expired. Request a new one.';
  return msg;
}

export function CloudProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CloudState>({
    configured: cloud.cloudConfigured,
    email: null,
    auto: read('dayprior-cloud-auto') !== '0',
    running: false,
    lastBackupAt: read('dayprior-cloud-last'),
    error: null,
    blocked: null,
  });
  const patch = (p: Partial<CloudState>) => setState((s) => ({ ...s, ...p }));
  const runningRef = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Track sign-in state
  useEffect(() => {
    if (!cloud.cloudConfigured) return;
    const sb = cloud.supabase();
    void sb.auth.getSession().then(({ data }) => patch({ email: data.session?.user.email ?? null }));
    const { data } = sb.auth.onAuthStateChange((_e, session) => patch({ email: session?.user.email ?? null }));
    return () => data.subscription.unsubscribe();
  }, []);

  const backupNow = useCallback(async (force = false) => {
    if (!cloud.cloudConfigured || !stateRef.current.email || runningRef.current) return;
    if (!navigator.onLine) {
      patch({ error: 'You are offline. Backup will run when you are back online.' });
      return;
    }
    runningRef.current = true;
    patch({ running: true, error: null });
    try {
      const plan = await cloud.backupToCloud(await backupRepo.exportAll(), force);
      if (plan.blocked) {
        patch({ blocked: plan.blocked });
      } else {
        const now = new Date().toISOString();
        write('dayprior-cloud-last', now);
        patch({ lastBackupAt: now, blocked: null });
      }
    } catch (e) {
      patch({ error: friendly(e) });
    } finally {
      runningRef.current = false;
      patch({ running: false });
    }
  }, []);

  // Watch for local changes (a small fingerprint of all data)
  const fingerprint = useLiveQuery(async () => {
    const [tasks, series, logs] = await Promise.all([db.tasks.toArray(), db.series.toArray(), db.dayLogs.toArray()]);
    const maxT = tasks.reduce((m, t) => (t.updatedAt > m ? t.updatedAt : m), '');
    const maxS = series.reduce((m, s) => (s.updatedAt > m ? s.updatedAt : m), '');
    const logSig = logs.map((l) => `${l.date}:${l.plannedIds.length}:${l.completedIds.length}`).join();
    return `${tasks.length}|${maxT}|${series.length}|${maxS}|${logSig}`;
  }, []);

  useEffect(() => {
    if (!fingerprint || !state.email || !state.auto || state.blocked) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void backupNow(), 10_000);
    return () => window.clearTimeout(timer.current);
  }, [fingerprint, state.email, state.auto, state.blocked, backupNow]);

  // Flush when the app goes to the background, and retry when back online.
  useEffect(() => {
    const flush = () => {
      if (timer.current && document.visibilityState === 'hidden') {
        window.clearTimeout(timer.current);
        timer.current = undefined;
        void backupNow();
      }
    };
    const online = () => stateRef.current.auto && void backupNow();
    document.addEventListener('visibilitychange', flush);
    window.addEventListener('online', online);
    return () => {
      document.removeEventListener('visibilitychange', flush);
      window.removeEventListener('online', online);
    };
  }, [backupNow]);

  const ctx: Ctx = {
    ...state,
    setAuto: (v) => {
      write('dayprior-cloud-auto', v ? '1' : '0');
      patch({ auto: v });
    },
    sendCode: async (email) => {
      patch({ error: null });
      try {
        await cloud.sendCode(email.trim());
      } catch (e) {
        patch({ error: friendly(e) });
        throw e;
      }
    },
    verifyCode: async (email, code) => {
      patch({ error: null });
      try {
        await cloud.verifyCode(email.trim(), code.trim());
      } catch (e) {
        patch({ error: friendly(e) });
        throw e;
      }
      // First sign-in on this phone: never let an empty phone overwrite the cloud.
      const localTasks = await db.tasks.count();
      const remote = await cloud.cloudTaskCount().catch(() => 0);
      if (localTasks === 0 && remote > 0) patch({ blocked: 'local-empty', email });
      else await backupNow();
    },
    signOut: async () => {
      await cloud.signOut();
      patch({ email: null, blocked: null, error: null });
    },
    backupNow,
    restoreFromCloud: async () => {
      const rows = await cloud.fetchAllRows();
      const result = validateBackup(JSON.stringify({ app: 'DayPrior', format: 2, exportedAt: '', ...fromRows(rows) }));
      if (!result.ok) return `The cloud copy could not be read: ${result.error} Nothing was changed.`;
      const current = await db.tasks.count();
      const ok = window.confirm(
        `Restore ${result.tasks.length} tasks from the cloud?\n\nThis REPLACES all ${current} tasks on this phone (including the Trash, repeating tasks and history).`,
      );
      if (!ok) return 'Restore cancelled.';
      await backupRepo.restoreAll(result);
      patch({ blocked: null });
      return `Restored ${result.tasks.length} tasks from the cloud.`;
    },
  };

  return <CloudContext.Provider value={ctx}>{children}</CloudContext.Provider>;
}
