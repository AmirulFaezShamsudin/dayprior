import { useState } from 'react';

function read(key: string, initial: boolean): boolean {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? initial : raw === '1';
  } catch {
    return initial;
  }
}

/**
 * A boolean remembered on this device (e.g. whether a section is collapsed).
 * If `key` changes (e.g. a new day), the value is re-read for the new key.
 */
export function useLocalFlag(key: string, initial: boolean): [boolean, (v: boolean) => void] {
  const [state, setState] = useState(() => ({ key, value: read(key, initial) }));
  const value = state.key === key ? state.value : read(key, initial);

  const set = (v: boolean) => {
    setState({ key, value: v });
    try {
      localStorage.setItem(key, v ? '1' : '0');
    } catch {
      /* storage unavailable; keep in memory only */
    }
  };
  return [value, set];
}
