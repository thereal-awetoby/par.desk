import { cached } from "./cache";
import { getSolanaTokenStats } from "./coingecko";
import type { Asset, AssetDetail, PremiumRow, UnderlyingQuote } from "./types";

// FINNHUB_API_KEY is optional (a free key from finnhub.io works). Without it no share price or
// premium is shown; liquidity and holders still load.
const FINNHUB_KEY = process.env.FINNHUB_API_KEY?.trim() || undefined;

/** True when share prices, and so premiums, can be loaded. */
export function premiumsAvailable(): boolean {
  return !!FINNHUB_KEY;
}

/** How many tokens the markets page compares with their share: the largest by market cap.
 *  Quotes are kept for two minutes, so this many is at most 20 Finnhub calls a minute,
 *  well inside the free plan's 60. */
export const PREMIUM_LIMIT = 40;

/** A gap wider than this means the token and the share are not priced per the same unit
 *  (for example a split the token hasn't applied yet), so no premium is shown. */
const MAX_GAP_PCT = 50;

function gapPct(tokenPrice: number, sharePrice: number): number {
  return ((tokenPrice - sharePrice) / sharePrice) * 100;
}

// Finnhub also allows at most 30 calls a second, so calls start at least 60 ms apart.
// Held on globalThis so every server route bundle shares the same spacing.
const pace = globalThis as unknown as { __finnhubNextCall?: number };
async function finnhubTurn(): Promise<void> {
  const now = Date.now();
  const at = Math.max(now, pace.__finnhubNextCall ?? 0);
  pace.__finnhubNextCall = at + 60;
  if (at > now) await new Promise((r) => setTimeout(r, at - now));
}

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

/** Latest US market price of a stock or fund from Finnhub, kept for two minutes. Null for unknown tickers. */
async function getSharePrice(ticker: string): Promise<{ price: number; asOf: string | null } | null> {
  const key = FINNHUB_KEY;
  if (!key) return null;
  return cached(`quote:${ticker}`, 2 * 60 * 1000, async () => {
    await finnhubTurn();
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
    const gap = d.price != null ? gapPct(d.price, share.price) : null;
    // Too wide a gap means a unit mismatch (see MAX_GAP_PCT), so neither number is shown.
    if (gap == null || Math.abs(gap) <= MAX_GAP_PCT) {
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

/** The largest tokenized assets (see PREMIUM_LIMIT) next to the share each tracks. Tokens without
 *  a known ticker, or whose share price didn't load, are left out. */
export async function getPremiums(assets: Asset[]): Promise<PremiumRow[]> {
  if (!FINNHUB_KEY) return [];
  const picks = assets
    .filter((a) => a.world === "rwa" && a.price != null && a.price > 0)
    .map((a) => ({ a, ticker: trackedTicker(a.name, a.symbol) }))
    .filter((x): x is { a: Asset; ticker: string } => x.ticker !== null)
    .sort((x, y) => (y.a.marketCap ?? 0) - (x.a.marketCap ?? 0))
    .slice(0, PREMIUM_LIMIT);
  const quotes = await Promise.all(picks.map((x) => getSharePrice(x.ticker).catch(() => null)));
  const rows: PremiumRow[] = [];
  picks.forEach(({ a, ticker }, i) => {
    const q = quotes[i];
    const price = a.price as number;
    if (!q) return;
    const premiumPct = gapPct(price, q.price);
    if (Math.abs(premiumPct) > MAX_GAP_PCT) return;
    rows.push({ id: a.id, name: a.name, symbol: a.symbol, image: a.image, ticker, price, share: q.price, premiumPct, asOf: q.asOf });
  });
  return rows;
}
