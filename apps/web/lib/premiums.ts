import { useEffect, useState } from "react";
import type { PremiumRow, PremiumsResponse } from "./types";

/** Premiums for the markets page. "off" means the server has no share prices to compare with. */
export type Premiums =
  | { status: "loading" | "off" | "failed" }
  | { status: "ready"; rows: PremiumRow[]; byId: Map<string, PremiumRow>; limit: number };

// The table and the highlight card share one request, reused for a minute.
let request: { at: number; promise: Promise<PremiumsResponse> } | null = null;

function load(): Promise<PremiumsResponse> {
  if (!request || Date.now() - request.at > 60_000) {
    const promise = fetch("/api/premiums").then(async (r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return (await r.json()) as PremiumsResponse;
    });
    request = { at: Date.now(), promise };
    // A failed request isn't reused, so the next page view tries again.
    promise.catch(() => {
      if (request?.promise === promise) request = null;
    });
  }
  return request.promise;
}

export function usePremiums(): Premiums {
  const [state, setState] = useState<Premiums>({ status: "loading" });
  useEffect(() => {
    let alive = true;
    load().then(
      (r) => {
        if (!alive) return;
        if (!r.available) setState({ status: "off" });
        else setState({ status: "ready", rows: r.items, byId: new Map(r.items.map((x) => [x.id, x])), limit: r.limit });
      },
      () => {
        if (alive) setState({ status: "failed" });
      },
    );
    return () => {
      alive = false;
    };
  }, []);
  return state;
}

/** "+0.21%" or "−0.13%", with a true minus sign. */
export function fmtPremium(v: number): string {
  if (Math.abs(v) < 0.005) return "0.00%";
  return `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(2)}%`;
}
