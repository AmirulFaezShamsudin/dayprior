/**
 * Registers the service worker (offline support) and shows a small banner
 * when a new version of DayPrior has been downloaded.
 */
import { useRegisterSW } from 'virtual:pwa-register/react';

export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      // Check for updates each time the app comes back to the foreground.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void registration?.update();
      });
    },
  });

  if (!needRefresh) return null;

  return (
    <div
      role="status"
      className="animate-toast-in fixed inset-x-4 z-40 mx-auto flex max-w-md items-center justify-between gap-2 rounded-2xl bg-accent px-4 py-3 text-white shadow-lg"
      style={{ top: 'calc(env(safe-area-inset-top) + 8px)' }}
    >
      <span className="text-[15px]">A new version of DayPrior is ready.</span>
      <span className="flex shrink-0">
        <button onClick={() => setNeedRefresh(false)} className="min-h-11 px-2 text-[15px] opacity-80">Later</button>
        <button onClick={() => updateServiceWorker(true)} className="min-h-11 px-2 text-[15px] font-semibold">Update</button>
      </span>
    </div>
  );
}
