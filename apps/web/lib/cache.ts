/** Tiny in-memory TTL cache. Good enough for a demo; keeps CoinGecko calls low.
 *  Held on globalThis so every server route bundle shares one store —
 *  Next.js may instantiate this module separately per route.
 *  Callers asking for the same key at the same time share one request, and when a
 *  refresh fails the last good value is served for a short while instead of an error. */
type Entry = { data: unknown; exp: number };
const g = globalThis as unknown as {
  __stockchainCache?: Map<string, Entry>;
  __stockchainPending?: Map<string, Promise<unknown>>;
};
const store = (g.__stockchainCache ??= new Map<string, Entry>());
const pending = (g.__stockchainPending ??= new Map<string, Promise<unknown>>());

/** How long a stale value is reused after a failed refresh before the next attempt. */
const RETRY_MS = 30_000;

async function refresh<T>(key: string, ttlMs: number, fn: () => Promise<T>, stale: Entry | undefined): Promise<T> {
  try {
    const data = await fn();
    store.set(key, { data, exp: Date.now() + ttlMs });
    // opportunistic prune
    if (store.size > 500) {
      const now = Date.now();
      for (const [k, v] of store) if (v.exp < now) store.delete(k);
    }
    return data;
  } catch (e) {
    if (!stale) throw e;
    store.set(key, { data: stale.data, exp: Date.now() + RETRY_MS });
    return stale.data as T;
  }
}

export async function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && hit.exp > Date.now()) return hit.data as T;
  const inflight = pending.get(key);
  if (inflight) return inflight as Promise<T>;
  const p = refresh(key, ttlMs, fn, hit);
  pending.set(key, p);
  const clear = () => {
    if (pending.get(key) === p) pending.delete(key);
  };
  p.then(clear, clear);
  return p;
}
