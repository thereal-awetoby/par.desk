import { cached } from "./cache";
import { getAssets, getPriceHistory, getRwaTicker, getSolanaAddress, getSolanaTokenStats } from "./coingecko";
import { closedStretches, usMarketSession, type MarketSession } from "./market-hours";
import { gapLabel } from "./regime";
import type { Asset, AssetDetail, AssetKind, ChartPoint, ClosedDrift, PremiumRow, SameShareToken, UnderlyingQuote } from "./types";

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

/**
 * Tokens that are the listed share itself, issued on-chain by the company through Securitize, by
 * CoinGecko id. Their names don't say which share they are, so they're listed here. Only wallets
 * approved on Securitize's platform can hold them, so they rarely trade on-chain.
 */
const SHARE_ITSELF: Record<string, string> = {
  "securitize-corp": "SECZ",
  "currenc-group-inc": "CURR",
};

/** A known share-itself token or one with no recent trades may have a stale price rather
 *  than a unit mismatch, so its full gap is shown. */
function maxGap(a: { id: string; volume: number | null }): number {
  return a.id in SHARE_ITSELF || a.volume === 0 ? Infinity : MAX_GAP_PCT;
}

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
 * US ticker of the stock or fund a token tracks, read from how the largest issuers on Solana name
 * their tokens: xStocks ("NVIDIA xStock", NVDAx), Ondo ("NVIDIA (Ondo Tokenized Stock)", NVDAon) and
 * Backpack Securities ("Nvidia (Backpack Securities)", NVDA, the share's own ticker), plus the
 * tokens in SHARE_ITSELF by CoinGecko id.
 * Other tokens get null here; tickerOf asks CoinGecko about them.
 */
export function trackedTicker(name: string, symbol: string, id?: string): string | null {
  const s = symbol.trim();
  if (id && SHARE_ITSELF[id] === s.toUpperCase()) return SHARE_ITSELF[id];
  if (/\bxstock$/i.test(name.trim()) && /^[a-z0-9.]+x$/i.test(s)) return s.slice(0, -1).toUpperCase();
  if (/\(ondo tokenized\b/i.test(name) && /^[a-z0-9.]+on$/i.test(s)) return s.slice(0, -2).toUpperCase();
  if (/\bbackpack securities\b/i.test(name) && /^[a-z][a-z0-9.]{0,6}$/i.test(s)) return s.toUpperCase();
  return null;
}

/** The ticker a tokenized asset tracks: from its name when the issuer's naming says, otherwise from
 *  CoinGecko's grouping of tokens by the asset they track. Null when neither knows, so no share
 *  price is shown rather than a wrong one. */
export async function tickerOf(a: { id: string; name: string; symbol: string; world: Asset["world"] }): Promise<string | null> {
  if (a.world !== "rwa") return null;
  return trackedTicker(a.name, a.symbol, a.id) ?? (await getRwaTicker(a));
}

interface FinnhubQuote {
  /** Current price */
  c?: number;
  /** Time of the price, in Unix seconds */
  t?: number;
  /** Close of the previous session */
  pc?: number;
}

interface ShareQuote {
  price: number;
  asOf: string | null;
  previousClose: number | null;
}

/** Latest US market price of a stock or fund from Finnhub, kept for two minutes. Null for unknown tickers. */
async function getSharePrice(ticker: string): Promise<ShareQuote | null> {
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
    return {
      price: q.c,
      asOf: typeof q.t === "number" && q.t > 0 ? new Date(q.t * 1000).toISOString() : null,
      previousClose: typeof q.pc === "number" && q.pc > 0 ? q.pc : null,
    };
  });
}

const HOUR_MS = 60 * 60 * 1000;

/** The price at a moment from an hourly series: the nearest point within 40 minutes, or null. */
function priceAt(points: ChartPoint[], t: number): number | null {
  let lo = 0, hi = points.length - 1;
  if (hi < 0) return null;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (points[mid].t < t) lo = mid + 1;
    else hi = mid;
  }
  const near = [points[lo], points[lo - 1]].filter(Boolean).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0];
  return near && Math.abs(near.t - t) <= 40 * 60 * 1000 && near.v > 0 ? near.v : null;
}

function median(xs: number[]): number {
  const v = [...xs].sort((a, b) => a - b);
  const mid = v.length >> 1;
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
}

/** How far the token moved each time the market was shut, from the close to the next open:
 *  the median over weeknights and over weekends and holidays. Needs three nights or two
 *  weekends to say anything. */
export function closedDrift(points: ChartPoint[], now: number = Date.now()): ClosedDrift | null {
  if (points.length < 48) return null;
  const from = points[0].t;
  const to = Math.min(points[points.length - 1].t, now);
  const nights: number[] = [];
  const weekends: number[] = [];
  for (const { close, open } of closedStretches(from, to)) {
    const a = priceAt(points, close);
    const b = priceAt(points, open);
    if (a == null || b == null) continue;
    // A weeknight is 17.5 hours; anything longer spans a weekend or a holiday.
    (open - close < 20 * HOUR_MS ? nights : weekends).push(Math.abs(b / a - 1) * 100);
  }
  const overnightPct = nights.length >= 3 ? median(nights) : null;
  const weekendPct = weekends.length >= 2 ? median(weekends) : null;
  if (overnightPct == null && weekendPct == null) return null;
  return { overnightPct, weekendPct, days: Math.round((to - from) / (24 * HOUR_MS)) };
}

/** The token's gap to the share at the last close. With the market shut, Finnhub's price is that
 *  close, so the token is read at the time of the share price; while it's open, the previous
 *  session's close stands in. */
function gapAtLastClose(points: ChartPoint[], share: ShareQuote, session: MarketSession, widest: number): number | null {
  const at = session.open ? session.lastClose : share.asOf ? Date.parse(share.asOf) : session.lastClose;
  const shareThen = session.open ? share.previousClose : share.price;
  const tokenThen = priceAt(points, at);
  if (tokenThen == null || shareThen == null) return null;
  const gap = gapPct(tokenThen, shareThen);
  return Math.abs(gap) <= widest ? gap : null;
}

/** "xStocks", "Ondo" or "Backpack", from the names trackedTicker reads. */
function issuerOf(name: string): string | null {
  if (/\bxstock\b/i.test(name)) return "xStocks";
  if (/\bondo\b/i.test(name)) return "Ondo";
  if (/\bbackpack securities\b/i.test(name)) return "Backpack";
  return null;
}

const TOKENIZED: AssetKind[] = ["stock", "etf", "commodity"];

/** Every listed token on the same share, largest first, with its gap and Solana liquidity.
 *  Empty when the asset is the only one. */
async function sameShareTokens(d: AssetDetail, ticker: string, share: ShareQuote | null, session: MarketSession): Promise<SameShareToken[]> {
  const lists = await Promise.all(TOKENIZED.map((k) => getAssets(k).catch(() => [] as Asset[])));
  const others = lists.flat().filter((a) => a.id !== d.id);
  const tickers = await Promise.all(others.map((a) => tickerOf(a)));
  const listed = others.filter((_, i) => tickers[i] === ticker);
  if (listed.length === 0) return [];
  const all: Asset[] = [d, ...listed].sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0)).slice(0, 5);
  return Promise.all(
    all.map(async (a) => {
      const address = a.id === d.id ? d.solanaAddress : await getSolanaAddress(a.id);
      const stats = address ? await getSolanaTokenStats(address).catch(() => null) : null;
      const gap = share && a.price != null ? gapPct(a.price, share.price) : null;
      const premiumPct = gap != null && Math.abs(gap) <= maxGap(a) ? gap : null;
      return {
        id: a.id,
        name: a.name,
        symbol: a.symbol,
        image: a.image,
        issuer: issuerOf(a.name),
        price: a.price,
        premiumPct,
        regime: premiumPct == null ? null : gapLabel(premiumPct, { marketOpen: session.open, volume24h: a.volume }).regime,
        volume: a.volume,
        liquidityUsd: stats?.liquidityUsd ?? null,
      };
    }),
  );
}

type Extras = Pick<
  AssetDetail,
  "underlying" | "premiumPct" | "liquidityUsd" | "holders" | "ticker" | "regime" | "because" | "session" | "gapAtClose" | "drift" | "sameShare"
>;

/** Share price, premium and its label, the market session, the gap at the last close, how far the
 *  token moves while the market is shut and other tokens on the same share, for tokenized assets;
 *  Solana liquidity and holders for any token with a Solana address. Whatever can't be loaded stays null. */
export async function getMarketExtras(d: AssetDetail): Promise<Extras> {
  const ticker = await tickerOf(d);
  const session = usMarketSession();
  const [share, onchain, history] = await Promise.all([
    ticker ? getSharePrice(ticker).catch(() => null) : null,
    d.solanaAddress ? getSolanaTokenStats(d.solanaAddress).catch(() => null) : null,
    ticker ? getPriceHistory(d.id, 30).catch(() => null) : null,
  ]);
  const sameShare = ticker ? await sameShareTokens(d, ticker, share, session).catch(() => []) : [];

  let underlying: UnderlyingQuote | null = null;
  let premiumPct: number | null = null;
  if (ticker && share) {
    const gap = d.price != null ? gapPct(d.price, share.price) : null;
    // Too wide a gap means a unit mismatch (see MAX_GAP_PCT), so neither number is shown.
    if (gap == null || Math.abs(gap) <= maxGap(d)) {
      underlying = {
        symbol: ticker,
        label: "US market, via Finnhub",
        price: share.price,
        basis: "share",
        asOf: share.asOf,
        previousClose: share.previousClose,
      };
      premiumPct = gap;
    }
  }
  const label = premiumPct != null ? gapLabel(premiumPct, { marketOpen: session.open, volume24h: d.volume }) : null;

  return {
    underlying,
    premiumPct,
    liquidityUsd: onchain?.liquidityUsd ?? null,
    holders: onchain?.holders ?? null,
    ticker,
    regime: label?.regime ?? null,
    because: label?.because ?? null,
    session: ticker ? session : null,
    gapAtClose: underlying && share && history ? gapAtLastClose(history, share, session, maxGap(d)) : null,
    drift: history ? closedDrift(history) : null,
    sameShare,
  };
}

/** How many named tokens one request can price, for the watchlist. */
export const PREMIUM_IDS_LIMIT = 20;

/** Tokenized assets next to the share each tracks: the largest ones (see PREMIUM_LIMIT), or the
 *  ones named in `ids`. Tokens without a known ticker, or whose share price didn't load, are left out. */
export async function getPremiums(assets: Asset[], { ids, session = usMarketSession() }: { ids?: string[]; session?: MarketSession } = {}): Promise<PremiumRow[]> {
  if (!FINNHUB_KEY) return [];
  const wanted = ids ? new Set(ids.slice(0, PREMIUM_IDS_LIMIT)) : null;
  const candidates = assets.filter((a) => a.world === "rwa" && a.price != null && a.price > 0 && (!wanted || wanted.has(a.id)));
  const tickers = await Promise.all(candidates.map((a) => tickerOf(a)));
  const picks = candidates
    .map((a, i) => ({ a, ticker: tickers[i] }))
    .filter((x): x is { a: Asset; ticker: string } => x.ticker !== null)
    .sort((x, y) => (y.a.marketCap ?? 0) - (x.a.marketCap ?? 0))
    .slice(0, wanted ? PREMIUM_IDS_LIMIT : PREMIUM_LIMIT);
  const quotes = await Promise.all(picks.map((x) => getSharePrice(x.ticker).catch(() => null)));
  const rows: PremiumRow[] = [];
  picks.forEach(({ a, ticker }, i) => {
    const q = quotes[i];
    const price = a.price as number;
    if (!q) return;
    const premiumPct = gapPct(price, q.price);
    if (Math.abs(premiumPct) > maxGap(a)) return;
    const { regime, because } = gapLabel(premiumPct, { marketOpen: session.open, volume24h: a.volume });
    rows.push({
      id: a.id, name: a.name, symbol: a.symbol, image: a.image, ticker, price, share: q.price, premiumPct, asOf: q.asOf,
      volume: a.volume, regime, because,
    });
  });
  return rows;
}
