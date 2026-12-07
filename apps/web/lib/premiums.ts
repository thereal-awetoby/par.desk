import { useEffect, useState } from "react";
import { usd } from "./format";
import { REGIME_LABEL } from "./regime";
import type { MarketSession, PremiumRow, PremiumsResponse } from "./types";

/** What a gap is measured against, in a few words: "NVDA", or "gold" for a gold token. */
export function gapAgainst(row: Pick<PremiumRow, "basis" | "ticker">): string {
  return row.basis === "spot" ? "gold" : row.ticker;
}

/** A gap's label and the two prices behind it, for a tooltip. */
export function gapTitle(row: PremiumRow): string {
  const against = row.basis === "spot" ? `gold ${usd(row.share)} an ounce` : `${row.ticker} share ${usd(row.share)}`;
  return `${REGIME_LABEL[row.regime]}: token ${usd(row.price)}, ${against}`;
}

/** Premiums from /api/premiums. "off" means the server has no share prices to compare with. */
export type Premiums =
  | { status: "loading" | "off" | "failed" }
  | { status: "ready"; rows: PremiumRow[]; byId: Map<string, PremiumRow>; limit: number; session: MarketSession };

// Components asking for the same tokens share one request, reused for a minute.
const requests = new Map<string, { at: number; promise: Promise<PremiumsResponse> }>();

function load(ids: string): Promise<PremiumsResponse> {
  const held = requests.get(ids);
  if (held && Date.now() - held.at <= 60_000) return held.promise;
  const promise = fetch(ids ? `/api/premiums?ids=${encodeURIComponent(ids)}` : "/api/premiums").then(async (r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return (await r.json()) as PremiumsResponse;
  });
  requests.set(ids, { at: Date.now(), promise });
  // A failed request isn't reused, so the next page view tries again.
  promise.catch(() => {
    if (requests.get(ids)?.promise === promise) requests.delete(ids);
  });
  return promise;
}

/** The largest tokens' premiums; with `ids`, those tokens' premiums. `null` ids means the list
 *  of tokens isn't known yet, so nothing loads until it is. */
export function usePremiums(ids?: string[] | null): Premiums {
  const key = ids === undefined ? "" : ids === null ? null : [...ids].sort().join(",");
  const [state, setState] = useState<Premiums>({ status: "loading" });
  useEffect(() => {
    if (key === null) return;
    // No tokens named, so there's nothing to price.
    if (ids && ids.length === 0) {
      setState({ status: "off" });
      return;
    }
    let alive = true;
    setState({ status: "loading" });
    load(key).then(
      (r) => {
        if (!alive) return;
        if (!r.available) setState({ status: "off" });
        else setState({ status: "ready", rows: r.items, byId: new Map(r.items.map((x) => [x.id, x])), limit: r.limit, session: r.session });
      },
      () => {
        if (alive) setState({ status: "failed" });
      },
    );
    return () => {
      alive = false;
    };
    // `key` stands for `ids`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state;
}
