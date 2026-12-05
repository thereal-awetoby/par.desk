import { useSyncExternalStore } from "react";

/** localStorage key holding the watched asset ids as a JSON array, newest first. */
export const WATCHLIST_KEY = "stockchain:watchlist";
const CHANGE_EVENT = "stockchain:watchlist-change";

let lastRaw: string | null | undefined;
let lastIds: string[] = [];

function readIds(): string[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(WATCHLIST_KEY);
  } catch {
    raw = null;
  }
  // Return the same array while storage is unchanged, as useSyncExternalStore requires.
  if (raw === lastRaw) return lastIds;
  lastRaw = raw;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    lastIds = Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    lastIds = [];
  }
  return lastIds;
}

function writeIds(ids: string[]) {
  try {
    window.localStorage.setItem(WATCHLIST_KEY, JSON.stringify(ids));
  } catch {
    // Storage is full or blocked; the list stays as it was.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === WATCHLIST_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/**
 * Watched asset ids, newest first. `null` during the server render and hydration,
 * before the browser's saved list has been read.
 */
export function useWatchlist(): string[] | null {
  return useSyncExternalStore(subscribe, readIds, () => null);
}

export function toggleWatch(id: string) {
  const ids = readIds();
  writeIds(ids.includes(id) ? ids.filter((x) => x !== id) : [id, ...ids]);
}

export function removeWatch(id: string) {
  writeIds(readIds().filter((x) => x !== id));
}
