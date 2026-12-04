/**
 * Settings: appearance, timezone, how priority works, backup, export, Trash.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronRight, Download, FileSpreadsheet, Trash2, Upload } from 'lucide-react';
import { db } from '../data/db';
import { taskRepo } from '../data/taskRepo';
import { backupFileName, createBackup, validateBackup } from '../domain/backup';
import { csvFileName, tasksToCsv } from '../domain/csv';
import { DEFAULT_TIMEZONE } from '../domain/dates';
import type { DateKey } from '../domain/types';
import { PageHeader } from '../components/PageHeader';
import { TrashView } from '../components/TrashView';
import { useLocalString } from '../hooks/useLocalString';
import { useSettings, type Theme } from '../hooks/useSettings';
import { shareOrDownload } from '../utils/share';

type Status = { kind: 'ok' | 'error'; text: string } | null;

export function SettingsPage({ today }: { today: DateKey }) {
  const settings = useSettings();
  const [status, setStatus] = useState<Status>(null);
  const [view, setView] = useState<'main' | 'trash'>('main');
  const [showHelp, setShowHelp] = useState(false);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [lastBackup, setLastBackup] = useLocalString('dayprior-last-backup');
  const fileInput = useRef<HTMLInputElement>(null);
  const trashCount = useLiveQuery(() => db.tasks.filter((t) => !!t.deletedAt).count(), []) ?? 0;

  const timezones = useMemo(() => {
    try {
      return Intl.supportedValuesOf('timeZone');
    } catch {
      return [DEFAULT_TIMEZONE];
    }
  }, []);

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null));
  }, []);

  if (view === 'trash') return <TrashView onBack={() => setView('main')} />;

  const exportBackup = async () => {
    const tasks = await taskRepo.exportAll();
    const now = new Date();
    const file = new File([JSON.stringify(createBackup(tasks, now), null, 2)], backupFileName(now), { type: 'application/json' });
    if (await shareOrDownload(file, 'DayPrior backup')) {
      setLastBackup(now.toISOString());
      setStatus({ kind: 'ok', text: `Backup created with ${tasks.length} tasks.` });
    }
  };

  const exportCsv = async () => {
    const tasks = await taskRepo.listActive();
    const file = new File([tasksToCsv(tasks, today)], csvFileName(), { type: 'text/csv' });
    if (await shareOrDownload(file, 'DayPrior tasks')) {
      setStatus({ kind: 'ok', text: `Exported ${tasks.length} tasks as CSV.` });
    }
  };

  const importBackup = async (file: File) => {
    setStatus(null);
    const result = validateBackup(await file.text());
    if (!result.ok) {
      setStatus({ kind: 'error', text: `${result.error} Your current tasks have not been changed.` });
      return;
    }
    const current = (await taskRepo.exportAll()).length;
    const ok = window.confirm(
      `Restore ${result.tasks.length} tasks from this backup?\n\nThis REPLACES all ${current} tasks currently in DayPrior (including the Trash). This cannot be undone.`,
    );
    if (!ok) return;
    try {
      await taskRepo.replaceAll(result.tasks);
      setStatus({ kind: 'ok', text: `Restored ${result.tasks.length} tasks.` });
    } catch {
      setStatus({ kind: 'error', text: 'Restore failed. Your current tasks have not been changed.' });
    }
  };

  const daysSince = lastBackup ? Math.floor((Date.now() - Date.parse(lastBackup)) / 86_400_000) : null;

  return (
    <div className="px-4 pb-32">
      <PageHeader title="Settings" />

      <Group title="Appearance">
        <div className="p-2">
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-zinc-500/12 p-1">
            {(['light', 'dark', 'system'] as Theme[]).map((t) => (
              <button
                key={t}
                onClick={() => settings.update({ theme: t })}
                aria-pressed={settings.theme === t}
                className={`h-10 rounded-lg text-[15px] font-medium capitalize ${settings.theme === t ? 'bg-card shadow-sm' : 'text-muted'}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </Group>

      <Group title="Timezone" footer="Decides when “today” starts and how many days are left until each deadline.">
        <label className="flex min-h-12 items-center justify-between gap-3 px-4">
          <span className="text-[16px]">Timezone</span>
          <select
            value={settings.timezone}
            onChange={(e) => settings.update({ timezone: e.target.value })}
            className="max-w-[60%] bg-transparent text-right text-[16px] text-muted outline-none"
          >
            {timezones.map((tz) => <option key={tz} value={tz}>{tz.replace(/_/g, ' ')}</option>)}
          </select>
        </label>
      </Group>

      <Group title="Priority">
        <Row onClick={() => setShowHelp(!showHelp)} label="How priority is calculated" chevron={showHelp ? 'down' : 'right'} />
        {showHelp && <PriorityHelp />}
        <div className="flex min-h-12 items-center justify-between border-t border-line px-4 text-[16px] text-muted">
          <span>Custom scoring weights</span>
          <span className="text-[14px]">Phase 4</span>
        </div>
      </Group>

      <Group
        title="Backup"
        footer={
          <span className={daysSince === null || daysSince >= 7 ? 'text-orange-600 dark:text-orange-400' : ''}>
            {daysSince === null
              ? 'No backup yet. Your tasks exist only on this phone.'
              : `Last backup: ${daysSince === 0 ? 'today' : `${daysSince} day${daysSince === 1 ? '' : 's'} ago`}.`}{' '}
            Save backups to Files or iCloud Drive.
          </span>
        }
      >
        <Row icon={<Download size={20} className="text-accent" />} label="Back up now" onClick={exportBackup} />
        <Row icon={<Upload size={20} className="text-accent" />} label="Restore from backup…" onClick={() => fileInput.current?.click()} />
        <Row icon={<FileSpreadsheet size={20} className="text-accent" />} label="Export as CSV (for Excel)" onClick={exportCsv} />
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void importBackup(file);
          }}
        />
      </Group>
      {status && (
        <p role="status" className={`mt-3 rounded-xl px-4 py-3 text-[15px] ${status.kind === 'ok' ? 'bg-green-500/12 text-green-700 dark:text-green-400' : 'bg-red-500/12 text-red-700 dark:text-red-400'}`}>
          {status.text}
        </p>
      )}

      <Group title="Deleted tasks">
        <Row icon={<Trash2 size={20} className="text-muted" />} label="Trash" detail={String(trashCount)} onClick={() => setView('trash')} chevron="right" />
      </Group>

      <Group
        title="Storage"
        footer="All tasks are stored only on this device. Nothing is sent to any server. Removing DayPrior from the Home Screen deletes its data, so keep backups."
      >
        <div className="flex min-h-12 items-center justify-between px-4 text-[16px]">
          <span>Protected storage</span>
          <span className="text-[14px] text-muted">{persisted === null ? 'Unknown' : persisted ? 'On' : 'Not granted'}</span>
        </div>
      </Group>

      <p className="mt-8 text-center text-[12px] text-muted">DayPrior {__APP_VERSION__}</p>
    </div>
  );
}

function Group({ title, footer, children }: { title: string; footer?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="px-1 text-[13px] font-semibold tracking-wide text-muted uppercase">{title}</h2>
      <div className="mt-2 overflow-hidden rounded-2xl bg-card">{children}</div>
      {footer && <p className="mt-2 px-1 text-[13px] text-muted">{footer}</p>}
    </section>
  );
}

function Row({ icon, label, detail, onClick, chevron }: {
  icon?: React.ReactNode; label: string; detail?: string; onClick: () => void; chevron?: 'right' | 'down';
}) {
  return (
    <button onClick={onClick} className="flex min-h-12 w-full items-center gap-3 border-b border-line px-4 text-left text-[16px] last:border-b-0">
      {icon}
      <span className="flex-1">{label}</span>
      {detail && <span className="text-[15px] text-muted">{detail}</span>}
      {chevron && <ChevronRight size={18} className={`text-muted transition-transform ${chevron === 'down' ? 'rotate-90' : ''}`} />}
    </button>
  );
}

function PriorityHelp() {
  const row = 'flex justify-between py-1';
  return (
    <div className="border-t border-line px-4 py-3 text-[14px] leading-relaxed">
      <p className="font-semibold">Priority = Urgency × Significance</p>
      <p className="mt-2 font-medium text-muted">Urgency (calendar days to deadline)</p>
      <div className="tabular-nums">
        <div className={row}><span>Overdue</span><span>6</span></div>
        <div className={row}><span>Due today</span><span>5</span></div>
        <div className={row}><span>Due tomorrow</span><span>4</span></div>
        <div className={row}><span>In 2–3 days</span><span>3</span></div>
        <div className={row}><span>In 4–7 days</span><span>2</span></div>
        <div className={row}><span>Later, or no deadline</span><span>1</span></div>
      </div>
      <p className="mt-2 font-medium text-muted">Significance (you choose)</p>
      <p>5 Critical · 4 Very important · 3 Important · 2 Minor · 1 Optional</p>
      <p className="mt-2 font-medium text-muted">Result</p>
      <div className="tabular-nums">
        <div className={row}><span className="font-semibold text-red-600 dark:text-red-400">Critical</span><span>20–30</span></div>
        <div className={row}><span className="font-semibold text-orange-600 dark:text-orange-400">High</span><span>12–19</span></div>
        <div className={row}><span className="font-semibold text-blue-600 dark:text-blue-400">Medium</span><span>6–11</span></div>
        <div className={row}><span className="font-semibold text-muted">Low</span><span>1–5</span></div>
      </div>
      <p className="mt-2 text-muted">
        Ties are broken by earlier deadline, then higher significance, then the older task. Pinned tasks sit at the top of
        their section without changing their score.
      </p>
    </div>
  );
}
