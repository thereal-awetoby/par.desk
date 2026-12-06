import { useCallback, useEffect, useState } from "react";
import { TRADE_SIZES, type TradeCost, type TradeCostResponse } from "./types";

/** One order size's cost. "no-route": Jupiter can't route the swap. "busy": Jupiter is limiting requests. */
export type TradeQuote =
  | { status: "loading" | "no-route" | "busy" | "failed" }
  | { status: "ready"; cost: TradeCost };

const LOADING: TradeQuote = { status: "loading" };

// A quote is reused for a minute, which is as long as the server keeps it.
const requests = new Map<string, { at: number; promise: Promise<TradeQuote> }>();

function load(mint: string, usd: number): Promise<TradeQuote> {
  const key = `${mint}:${usd}`;
  const held = requests.get(key);
  if (held && Date.now() - held.at <= 60_000) return held.promise;
  const promise = fetch(`/api/trade-cost?mint=${encodeURIComponent(mint)}&usd=${usd}`).then(
    async (r): Promise<TradeQuote> => {
      const body = (await r.json().catch(() => null)) as (Partial<TradeCostResponse> & { reason?: string }) | null;
      if (r.ok && body && "cost" in body) return body.cost ? { status: "ready", cost: body.cost } : { status: "no-route" };
      return { status: body?.reason === "busy" ? "busy" : "failed" };
    },
    (): TradeQuote => ({ status: "failed" }),
  );
  requests.set(key, { at: Date.now(), promise });
  // A failed quote isn't reused, so trying again asks again.
  promise.then((q) => {
    if ((q.status === "busy" || q.status === "failed") && requests.get(key)?.promise === promise) requests.delete(key);
  });
  return promise;
}

/**
 * The cost of each order size in TRADE_SIZES, smallest first so it shows sooner. When an order has
 * no route, or its quote doesn't come through, the larger ones aren't asked for and share its state.
 */
export function useTradeCost(mint: string): { quotes: TradeQuote[]; retry: () => void } {
  const [quotes, setQuotes] = useState<TradeQuote[]>(() => TRADE_SIZES.map(() => LOADING));
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    // On a retry, quotes that came through stay on screen.
    setQuotes((prev) => prev.map((q) => (q.status === "ready" ? q : LOADING)));
    (async () => {
      for (let i = 0; i < TRADE_SIZES.length; i++) {
        const q = await load(mint, TRADE_SIZES[i]);
        if (!alive) return;
        if (q.status === "ready") {
          setQuotes((prev) => prev.map((p, j) => (j === i ? q : p)));
          continue;
        }
        setQuotes((prev) => prev.map((p, j) => (j >= i ? q : p)));
        return;
      }
    })();
    return () => {
      alive = false;
    };
  }, [mint, attempt]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { quotes, retry };
}
