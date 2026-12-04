/**
 * Settings → Cloud backup (Supabase).
 */
import { useState } from 'react';
import { Cloud, CloudDownload, CloudUpload, LogOut } from 'lucide-react';
import { useCloud } from '../hooks/useCloudBackup';

export function CloudSection() {
  const c = useCloud();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await fn();
    } catch {
      /* error shown from context */
    } finally {
      setBusy(false);
    }
  };

  let body: React.ReactNode;
  if (!c.configured) {
    body = (
      <p className="px-4 py-3 text-[15px] text-muted">
        Not set up yet. Follow CLOUD_SETUP.md in the project to connect a free Supabase account.
      </p>
    );
  } else if (!c.email) {
    body = (
      <form
        className="space-y-3 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            if (mode === 'signin') {
              await c.signIn(email, password);
            } else {
              const signedIn = await c.signUp(email, password);
              if (!signedIn) {
                setMode('signin');
                setMessage('Account created. Check your email and tap the confirmation link, then come back and sign in here.');
              }
            }
          });
        }}
      >
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-zinc-500/12 p-1">
          {(['signin', 'signup'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              aria-pressed={mode === m}
              className={`h-10 rounded-lg text-[15px] font-medium ${mode === m ? 'bg-card shadow-sm' : 'text-muted'}`}
            >
              {m === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          ))}
        </div>
        <input
          type="email"
          inputMode="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          className="h-12 w-full rounded-xl bg-zinc-500/12 px-4 outline-none"
        />
        <input
          type="password"
          autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={mode === 'signin' ? 'Password' : 'Choose a password (8+ characters)'}
          className="h-12 w-full rounded-xl bg-zinc-500/12 px-4 outline-none"
        />
        <button
          type="submit"
          disabled={busy || !email.includes('@') || password.length < (mode === 'signup' ? 8 : 1)}
          className="h-12 w-full rounded-xl bg-accent text-[17px] font-semibold text-white disabled:opacity-40"
        >
          {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
        </button>
        {mode === 'signup' && (
          <p className="text-[13px] text-muted">First time only. Let your iPhone suggest a strong password and save it.</p>
        )}
      </form>
    );
  } else {
    const last = c.lastBackupAt ? new Date(c.lastBackupAt) : null;
    body = (
      <>
        <div className="flex min-h-12 items-center gap-3 border-b border-line px-4">
          <Cloud size={20} className="text-accent" />
          <span className="min-w-0 flex-1 truncate text-[16px]">{c.email}</span>
        </div>
        <label className="flex min-h-12 items-center justify-between border-b border-line px-4 text-[16px]">
          Automatic backup
          <button
            role="switch"
            aria-checked={c.auto}
            onClick={() => c.setAuto(!c.auto)}
            className={`h-7 w-12 rounded-full p-0.5 transition-colors ${c.auto ? 'bg-green-500' : 'bg-zinc-500/25'}`}
          >
            <span className={`block h-6 w-6 rounded-full bg-white shadow transition-transform ${c.auto ? 'translate-x-5' : ''}`} />
          </button>
        </label>
        <button disabled={c.running} onClick={() => run(() => c.backupNow())} className="flex min-h-12 w-full items-center gap-3 border-b border-line px-4 text-left text-[16px] disabled:opacity-50">
          <CloudUpload size={20} className="text-accent" /> {c.running ? 'Backing up…' : 'Back up to cloud now'}
        </button>
        <button
          disabled={busy}
          onClick={() => run(async () => setMessage(await c.restoreFromCloud()))}
          className="flex min-h-12 w-full items-center gap-3 border-b border-line px-4 text-left text-[16px] disabled:opacity-50"
        >
          <CloudDownload size={20} className="text-accent" /> Restore from cloud…
        </button>
        <button onClick={() => run(c.signOut)} className="flex min-h-12 w-full items-center gap-3 px-4 text-left text-[16px] text-red-600 dark:text-red-400">
          <LogOut size={20} /> Sign out
        </button>
        <p className="border-t border-line px-4 py-2 text-[13px] text-muted">
          {last ? `Last cloud backup: ${last.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}` : 'Not backed up to the cloud yet.'}
        </p>
      </>
    );
  }

  return (
    <section className="mt-6">
      <h2 className="px-1 text-[13px] font-semibold tracking-wide text-muted uppercase">Cloud backup</h2>
      <div className="mt-2 overflow-hidden rounded-2xl bg-card">{body}</div>

      {c.blocked && (
        <div role="alert" className="mt-3 space-y-2 rounded-xl bg-orange-500/12 px-4 py-3 text-[15px] text-orange-800 dark:text-orange-300">
          <p>
            {c.blocked === 'local-empty'
              ? 'The cloud has tasks but this phone has none. Automatic backup is paused so nothing is overwritten.'
              : 'This phone has far fewer tasks than the cloud copy. Automatic backup is paused so nothing is lost.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => run(async () => setMessage(await c.restoreFromCloud()))} className="h-10 rounded-full bg-accent px-4 font-semibold text-white">
              Restore from cloud
            </button>
            <button
              onClick={() => {
                if (window.confirm('Replace the cloud copy with what is on this phone? Tasks only in the cloud will be removed.')) {
                  void run(() => c.backupNow(true));
                }
              }}
              className="h-10 rounded-full bg-card px-4"
            >
              Keep this phone’s data
            </button>
          </div>
        </div>
      )}
      {(c.error || message) && (
        <p role="status" className={`mt-3 rounded-xl px-4 py-3 text-[15px] ${c.error ? 'bg-red-500/12 text-red-700 dark:text-red-400' : 'bg-green-500/12 text-green-700 dark:text-green-400'}`}>
          {c.error ?? message}
        </p>
      )}
      {c.configured && <p className="mt-2 px-1 text-[13px] text-muted">One-way copy from this phone to your private Supabase project. Task text is stored there, protected by your sign-in.</p>}
    </section>
  );
}
