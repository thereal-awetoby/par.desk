/** Tiny in-memory TTL cache. Good enough for a demo; keeps CoinGecko calls low.
 *  Held on globalThis so every server route bundle shares one store —
 *  Next.js may instantiate this module separately per route. */
type Entry = { data: unknown; exp: number };
const g = globalThis as unknown as { __stockchainCache?: Map<string, Entry> };
const store = (g.__stockchainCache ??= new Map<string, Entry>());

export async function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && hit.exp > Date.now()) return hit.data as T;
  const data = await fn();
  store.set(key, { data, exp: Date.now() + ttlMs });
  // opportunistic prune
  if (store.size > 500) {
    const now = Date.now();
    for (const [k, v] of store) if (v.exp < now) store.delete(k);
  }
  return data;
}
