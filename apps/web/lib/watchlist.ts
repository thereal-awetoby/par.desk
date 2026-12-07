import { useSyncExternalStore } from "react";

/** localStorage key holding the watched asset ids as a JSON array, newest first. */
export const WATCHLIST_KEY = "stockchain:watchlist";
const CHANGE_EVENT = "stockchain:watchlist-change";

let lastRaw: string | null | undefined;
let lastIds: string[] = [];

// When the browser blocks storage, as some privacy settings do, the list is kept in memory
// instead, so the watchlist still works until the page reloads or the tab closes.
let blocked = false;
let memoryRaw: string | null = null;

function getRaw(): string | null {
  if (!blocked) {
    try {
      return window.localStorage.getItem(WATCHLIST_KEY);
    } catch {
      blocked = true;
    }
  }
  return memoryRaw;
}

function setRaw(raw: string) {
  if (!blocked) {
    try {
      window.localStorage.setItem(WATCHLIST_KEY, raw);
      return;
    } catch {
      // Blocked, or storage is full: keep this tab's list in memory from now on.
      blocked = true;
    }
  }
  memoryRaw = raw;
}

/** False once the browser has refused storage, so the list lasts only until a reload or the tab closing. */
export function watchlistIsSaved(): boolean {
  return !blocked;
}

function readIds(): string[] {
  const raw = getRaw();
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
  setRaw(JSON.stringify(ids));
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
