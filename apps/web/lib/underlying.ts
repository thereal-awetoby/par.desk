import { cached } from "./cache";
import { getSolanaTokenStats } from "./coingecko";
import type { AssetDetail, UnderlyingQuote } from "./types";

// FINNHUB_API_KEY is optional (a free key from finnhub.io works). Without it the asset page
// shows no share price or premium; liquidity and holders still load.
const FINNHUB_KEY = process.env.FINNHUB_API_KEY?.trim() || undefined;

/**
 * US ticker of the stock or fund a token tracks, read from how the two largest issuers on Solana
 * name their tokens: xStocks ("NVIDIA xStock", NVDAx) and Ondo ("NVIDIA (Ondo Tokenized Stock)", NVDAon).
 * Other tokens get null, so no share price is shown rather than a wrong one.
 */
export function trackedTicker(name: string, symbol: string): string | null {
  const s = symbol.trim();
  if (/\bxstock$/i.test(name.trim()) && /^[a-z0-9.]+x$/i.test(s)) return s.slice(0, -1).toUpperCase();
  if (/\(ondo tokenized\b/i.test(name) && /^[a-z0-9.]+on$/i.test(s)) return s.slice(0, -2).toUpperCase();
  return null;
}

interface FinnhubQuote {
  /** Current price */
  c?: number;
  /** Time of the price, in Unix seconds */
  t?: number;
}

/** Latest US market price of a stock or fund from Finnhub, kept for a minute. Null for unknown tickers. */
async function getSharePrice(ticker: string): Promise<{ price: number; asOf: string | null } | null> {
  const key = FINNHUB_KEY;
  if (!key) return null;
  return cached(`quote:${ticker}`, 60 * 1000, async () => {
    const res = await fetch(`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(ticker)}`, {
      headers: { "X-Finnhub-Token": key },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`Finnhub quote ${ticker} → HTTP ${res.status}`);
    const q = (await res.json()) as FinnhubQuote;
    // Unknown tickers come back with every field set to 0.
    if (typeof q.c !== "number" || !(q.c > 0)) return null;
    return { price: q.c, asOf: typeof q.t === "number" && q.t > 0 ? new Date(q.t * 1000).toISOString() : null };
  });
}

/** Share price and premium for tokenized assets, and Solana liquidity and holders for any token
 *  with a Solana address. Whatever can't be loaded stays null. */
export async function getMarketExtras(
  d: AssetDetail,
): Promise<Pick<AssetDetail, "underlying" | "premiumPct" | "liquidityUsd" | "holders">> {
  const ticker = d.world === "rwa" ? trackedTicker(d.name, d.symbol) : null;
  const [share, onchain] = await Promise.all([
    ticker ? getSharePrice(ticker).catch(() => null) : null,
    d.solanaAddress ? getSolanaTokenStats(d.solanaAddress).catch(() => null) : null,
  ]);

  let underlying: UnderlyingQuote | null = null;
  let premiumPct: number | null = null;
  if (ticker && share) {
    const gap = d.price != null ? ((d.price - share.price) / share.price) * 100 : null;
    // A gap this wide means the token and the share are not priced per the same unit
    // (for example a split the token hasn't applied yet), so neither number is shown.
    if (gap == null || Math.abs(gap) <= 50) {
      underlying = { symbol: ticker, label: "US market, via Finnhub", price: share.price, basis: "share", asOf: share.asOf };
      premiumPct = gap;
    }
  }

  return {
    underlying,
    premiumPct,
    liquidityUsd: onchain?.liquidityUsd ?? null,
    holders: onchain?.holders ?? null,
  };
}
