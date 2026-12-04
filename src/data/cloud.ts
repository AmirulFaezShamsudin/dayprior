/**
 * Supabase cloud backup — network layer.
 *
 * Optional: only active when a Supabase URL and public key are set in Vercel
 * (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY, or the NEXT_PUBLIC_SUPABASE_*
 * variables that Vercel's Supabase integration creates). Without them
 * the app works exactly as before, fully offline.
 *
 * The "anon" key is designed to be public; the database's Row Level Security
 * rules make sure each signed-in user can only read and write their own rows.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { chunk, planMirror, type CloudRow, type MirrorPlan, type RowKind } from '../domain/cloudSync';
import type { BackupData } from '../domain/backup';

// Either our own VITE_ names, or the public ones Vercel's Supabase integration adds.
const env = import.meta.env;
const URL = (env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL) as string | undefined;
const KEY = (env.VITE_SUPABASE_ANON_KEY ||
  env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY) as string | undefined;
const TABLE = 'backups';

export const cloudConfigured = !!(URL && KEY);

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  if (!cloudConfigured) throw new Error('Cloud backup is not set up.');
  client ??= createClient(URL!, KEY!, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'dayprior-auth' },
  });
  return client;
}

/**
 * Sign in with email + password. (A sign-in link would open in Safari, whose
 * storage is separate from the Home Screen app, so links are not used.)
 */
export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await supabase().auth.signInWithPassword({ email, password });
  if (error) throw error;
}

/**
 * Create the account (first time only). Returns false if Supabase still wants
 * the email confirmed before the first sign-in.
 */
export async function signUp(email: string, password: string): Promise<boolean> {
  const { data, error } = await supabase().auth.signUp({ email, password });
  if (error) throw error;
  return !!data.session;
}

export async function signOut(): Promise<void> {
  await supabase().auth.signOut();
}

async function cloudKeys(): Promise<{ kind: RowKind; id: string }[]> {
  const out: { kind: RowKind; id: string }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase().from(TABLE).select('kind,id').range(from, from + 999);
    if (error) throw error;
    out.push(...(data as { kind: RowKind; id: string }[]));
    if (data.length < 1000) return out;
  }
}

export async function fetchAllRows(): Promise<CloudRow[]> {
  const out: CloudRow[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase().from(TABLE).select('kind,id,data,updated_at').range(from, from + 999);
    if (error) throw error;
    out.push(...(data as CloudRow[]));
    if (data.length < 1000) return out;
  }
}

/** Number of task rows in the cloud. */
export async function cloudTaskCount(): Promise<number> {
  const { count, error } = await supabase().from(TABLE).select('id', { count: 'exact', head: true }).eq('kind', 'task');
  if (error) throw error;
  return count ?? 0;
}

/**
 * Make the cloud match this phone. Returns the plan; if `plan.blocked` is
 * set, nothing was changed (the caller should ask the user).
 */
export async function backupToCloud(local: BackupData, force = false): Promise<MirrorPlan> {
  const plan = planMirror(local, await cloudKeys(), force);
  if (plan.blocked) return plan;
  const now = new Date().toISOString();
  for (const part of chunk(plan.upload, 500)) {
    const { error } = await supabase()
      .from(TABLE)
      .upsert(part.map((r) => ({ ...r, updated_at: now })), { onConflict: 'user_id,kind,id' });
    if (error) throw error;
  }
  for (const kind of ['task', 'series', 'daylog'] as const) {
    const ids = plan.remove.filter((r) => r.kind === kind).map((r) => r.id);
    for (const part of chunk(ids, 200)) {
      const { error } = await supabase().from(TABLE).delete().eq('kind', kind).in('id', part);
      if (error) throw error;
    }
  }
  return plan;
}
