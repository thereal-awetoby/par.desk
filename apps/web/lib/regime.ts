// How far a token sits from the share it tracks, as a label that reads at a glance.
// The same rules run on the server and in the browser, so they live here with no data access.

/** Under this gap, in percent, the token is in line with the share: about what fees and the
 *  spread cost on a Solana exchange. */
export const TIGHT_PCT = 0.5;

/** From this gap the difference is well past trading costs. */
export const WIDE_PCT = 2;

/** Below this 24h trading volume in USD, a token's price says little, so its gap isn't read as a signal. */
export const THIN_VOLUME_USD = 10_000;

export type Regime = "tight" | "mild-premium" | "mild-discount" | "wide-premium" | "wide-discount" | "dislocated";

/** Why a gap counts as dislocated: the share isn't trading, or the token barely is. */
export type DislocatedBy = "closed" | "thin";

export interface GapLabel {
  regime: Regime;
  /** Set when the regime is "dislocated". */
  because: DislocatedBy | null;
}

/**
 * Dislocated whatever the gap: a token with no trades in the last 24 hours.
 * Tight: within TIGHT_PCT, whatever the session.
 * Dislocated: a wider gap while the US market is closed, or on a token with thin trading.
 *   The share price is stale or the token price is, so the gap can't be traded away right now.
 * Mild or wide premium or discount: a wider gap while both sides trade.
 */
export function gapLabel(pct: number, { marketOpen, volume24h }: { marketOpen: boolean; volume24h: number | null }): GapLabel {
  const size = Math.abs(pct);
  // A token nobody traded has no market price, so however small its gap, it isn't one you could trade at.
  if (volume24h === 0) return { regime: "dislocated", because: "thin" };
  if (size < TIGHT_PCT) return { regime: "tight", because: null };
  // A token that barely trades has an unreliable price whether the market is open or not, so that
  // reason comes first.
  if (volume24h != null && volume24h < THIN_VOLUME_USD) return { regime: "dislocated", because: "thin" };
  if (!marketOpen) return { regime: "dislocated", because: "closed" };
  const side = pct > 0 ? "premium" : "discount";
  return { regime: size < WIDE_PCT ? `mild-${side}` : `wide-${side}`, because: null };
}

export const REGIME_LABEL: Record<Regime, string> = {
  tight: "Tight",
  "mild-premium": "Mild premium",
  "mild-discount": "Mild discount",
  "wide-premium": "Wide premium",
  "wide-discount": "Wide discount",
  dislocated: "Dislocated",
};

/** The colour step of a regime's dot: size of the gap, or a ring when it's dislocated. */
export function regimeTone(r: Regime): "tight" | "mild" | "wide" | "dislocated" {
  return r === "tight" ? "tight" : r === "dislocated" ? "dislocated" : r.startsWith("mild") ? "mild" : "wide";
}

/** The filter on the markets page each regime falls under. */
export type GapFilter = "tight" | "premium" | "discount" | "dislocated";

export function gapFilterOf(r: Regime): GapFilter {
  if (r === "tight" || r === "dislocated") return r;
  return r.endsWith("premium") ? "premium" : "discount";
}

/** "+0.21%" or "−0.13%", with a true minus sign. */
export function fmtGap(v: number): string {
  if (Math.abs(v) < 0.005) return "0.00%";
  return `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(2)}%`;
}
