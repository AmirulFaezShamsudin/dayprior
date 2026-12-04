import { useEffect, useState } from 'react';
import { CalendarDays, CheckSquare, History, List, Settings, type LucideIcon } from 'lucide-react';
import { requestPersistentStorage } from './data/db';
import { taskRepo } from './data/taskRepo';
import { seriesRepo } from './data/seriesRepo';
import { expiredTrashIds } from './domain/trash';
import { useToday } from './hooks/useToday';
import { SettingsProvider, useSettings } from './hooks/useSettings';
import { TodayPage } from './pages/TodayPage';
import { UpcomingPage } from './pages/UpcomingPage';
import { AllTasksPage } from './pages/AllTasksPage';
import { SettingsPage } from './pages/SettingsPage';
import { HistoryPage } from './pages/HistoryPage';
import { UndoProvider } from './components/UndoToast';
import { CloudProvider } from './hooks/useCloudBackup';
import { UpdatePrompt } from './components/UpdatePrompt';

type Tab = 'today' | 'upcoming' | 'all' | 'history' | 'settings';

const TABS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: 'today', label: 'Today', icon: CheckSquare },
  { id: 'upcoming', label: 'Upcoming', icon: CalendarDays },
  { id: 'all', label: 'All Tasks', icon: List },
  { id: 'history', label: 'History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  return (
    <SettingsProvider>
      <CloudProvider>
        <UndoProvider>
          <Shell />
          <UpdatePrompt />
        </UndoProvider>
      </CloudProvider>
    </SettingsProvider>
  );
}

function Shell() {
  const { timezone, scoring } = useSettings();
  const today = useToday(timezone);
  const [tab, setTab] = useState<Tab>('today');

  useEffect(() => {
    void requestPersistentStorage();
    // Empty out tasks that have been in the Trash for more than 30 days.
    void taskRepo.exportAll().then((all) => {
      const expired = expiredTrashIds(all);
      if (expired.length) void taskRepo.deletePermanently(expired);
    });
  }, []);

  // Create today's and tomorrow's copies of repeating tasks (on open and at midnight).
  useEffect(() => {
    void seriesRepo.generateAll(today);
  }, [today]);


  return (
    <>
      {/* Re-draw every page when the scoring settings change */}
      <main key={JSON.stringify(scoring)} className="mx-auto min-h-dvh max-w-lg">
        {tab === 'today' ? (
          <TodayPage today={today} />
        ) : tab === 'upcoming' ? (
          <UpcomingPage today={today} />
        ) : tab === 'all' ? (
          <AllTasksPage today={today} />
        ) : tab === 'history' ? (
          <HistoryPage today={today} />
        ) : (
          <SettingsPage today={today} />
        )}
      </main>

      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-canvas/90 backdrop-blur-xl">
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {TABS.map(({ id, label, icon: Icon }) => (
            <li key={id}>
              <button
                onClick={() => {
                  setTab(id);
                  window.scrollTo(0, 0);
                }}
                aria-current={tab === id ? 'page' : undefined}
                className={`flex h-14 w-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                  tab === id ? 'text-accent' : 'text-muted'
                }`}
              >
                <Icon size={22} strokeWidth={tab === id ? 2.4 : 1.8} />
                {label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
