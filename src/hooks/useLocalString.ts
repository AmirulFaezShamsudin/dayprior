import { useState } from 'react';

/** A string remembered on this device. */
export function useLocalString(key: string): [string | null, (v: string) => void] {
  const [value, setValue] = useState<string | null>(() => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  });
  const set = (v: string) => {
    setValue(v);
    try {
      localStorage.setItem(key, v);
    } catch {
      /* keep in memory only */
    }
  };
  return [value, set];
}
