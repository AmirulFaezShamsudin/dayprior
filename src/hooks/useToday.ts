/**
 * Keeps track of "today" (in the app timezone) and refreshes it:
 *  - when the app opens,
 *  - when it returns from the background,
 *  - at midnight.
 * Because priority scores are calculated from "today", every score updates
 * automatically when this value changes.
 */
import { useEffect, useState } from 'react';
import { DEFAULT_TIMEZONE, msUntilNextMidnight, todayKey } from '../domain/dates';
import type { DateKey } from '../domain/types';

export function useToday(timeZone = DEFAULT_TIMEZONE): DateKey {
  const [today, setToday] = useState(() => todayKey(timeZone));

  useEffect(() => {
    const refresh = () => setToday(todayKey(timeZone));
    let timer: number;

    const scheduleMidnight = () => {
      timer = window.setTimeout(() => {
        refresh();
        scheduleMidnight();
      }, msUntilNextMidnight(timeZone) + 1000);
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        refresh();
        window.clearTimeout(timer); // timers can drift while the phone sleeps
        scheduleMidnight();
      }
    };

    refresh(); // also runs when the timezone setting changes
    scheduleMidnight();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [timeZone]);

  return today;
}
