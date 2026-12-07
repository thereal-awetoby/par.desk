export type AssetKind = "stock" | "etf" | "commodity" | "crypto";
export type World = "rwa" | "crypto";

export interface Asset {
  id: string;
  symbol: string;
  name: string;
  image: string | null;
  price: number | null;
  marketCap: number | null;
  volume: number | null;
  change24h: number | null;
  change7d: number | null;
  change30d: number | null;
  high24h: number | null;
  low24h: number | null;
  ath: number | null;
  atl: number | null;
  supply: number | null;
  marketCapRank: number | null;
  spark: number[];
  kind: AssetKind;
  world: World;
  platforms: string[];
  categories: string[];
  lastUpdated: string | null;
}

import type { MarketSession } from "./market-hours";
import type { DislocatedBy, Regime } from "./regime";

export type { MarketSession } from "./market-hours";

/** A tokenized asset next to the share it tracks, or for a gold token the price of gold, for the markets page. */
export interface PremiumRow {
  id: string;
  name: string;
  symbol: string;
  image: string | null;
  /** US ticker of the share, e.g. "NVDA"; "XAU" for a gold token. */
  ticker: string;
  /** "share" for a stock or fund share, "spot" for the price of an ounce of gold. */
  basis: "share" | "spot";
  /** Token price in USD. */
  price: number;
  /** Latest price in USD of what the token is compared with: a share, or an ounce of gold. */
  share: number;
  /** ((token price − share price) ÷ share price) × 100. */
  premiumPct: number;
  /** ISO time of the share price; null for gold. */
  asOf: string | null;
  /** Token's 24h trading volume in USD. */
  volume: number | null;
  regime: Regime;
  because: DislocatedBy | null;
}

/** What /api/premiums returns. `available` is false when no Finnhub key is set. */
export interface PremiumsResponse {
  available: boolean;
  /** How many of the largest tokens are compared with their share. */
  limit: number;
  items: PremiumRow[];
  /** The US market at the time of the response. */
  session: MarketSession;
}

/** How far a token moved while the US market was shut, from a close to the next open. */
export interface ClosedDrift {
  /** Median move, in percent, over closes followed by an open the next morning. */
  overnightPct: number | null;
  /** Median move over weekends and holidays. */
  weekendPct: number | null;
  /** Days of token history the medians come from. */
  days: number;
}

/** Another token on the same share, for the asset page comparison. */
export interface SameShareToken {
  id: string;
  name: string;
  symbol: string;
  image: string | null;
  /** Who issues it, e.g. "xStocks", "Ondo" or "Backpack", when the name says. */
  issuer: string | null;
  price: number | null;
  premiumPct: number | null;
  regime: Regime | null;
  volume: number | null;
  liquidityUsd: number | null;
}

/** Price of the real-world asset a token tracks: a share, an ETF unit or a commodity. */
export interface UnderlyingQuote {
  /** Ticker or code of the underlying, e.g. "NVDA", "SPY", "XAU". */
  symbol: string;
  /** Where the price comes from, shown under the value, e.g. "US market, via Finnhub". */
  label: string;
  /** USD price for the amount one token represents (apply any token multiplier first). */
  price: number;
  /** "share" for a stock or fund share price, "spot" for a commodity's market price. */
  basis: "share" | "spot";
  /** ISO time of the quote, if known. */
  asOf?: string | null;
  /** Close of the session before the current one, for a share. */
  previousClose?: number | null;
}

/** Order sizes Par gets a trading cost for, in US dollars, smallest first. */
export const TRADE_SIZES = [1000, 5000] as const;

/** What buying a token with USDC and selling the same tokens straight back costs, from Jupiter quotes. */
export interface TradeCost {
  /** Order size, in USDC. */
  usd: number;
  /** USDC back from selling the tokens the order bought. */
  back: number;
  /** (usd − back) ÷ usd × 100. */
  roundTripPct: number;
  /** The cost of a buy or a sell on its own, taking the round trip as two equal halves. */
  eachWayPct: number;
  /** Jupiter's fee on the buy and on the sell, in basis points, when the quotes give it. */
  feeBps: { buy: number | null; sell: number | null };
  /** When the quotes were made, in ms since 1970. */
  quotedAt: number;
}

/** What /api/trade-cost returns. `cost` is null when Jupiter can't route the swap. */
export interface TradeCostResponse {
  cost: TradeCost | null;
}

export interface AssetDetail extends Asset {
  description: string | null;
  website: string | null;
  athChangePct: number | null;
  atlChangePct: number | null;
  athDate: string | null;
  atlDate: string | null;
  fdv: number | null;
  /** The token's mint address on Solana, if it has one. */
  solanaAddress: string | null;
  /** The price in each currency CoinGecko quotes, keyed by its lowercase code: usd, eur, ngn, btc and so on. */
  prices: Record<string, number>;
  /** Underlying real-world price, for tokenized assets. The asset page shows "—" until this is set. */
  underlying?: UnderlyingQuote | null;
  /** ((token price − underlying price) ÷ underlying price) × 100. */
  premiumPct?: number | null;
  /** The share or gold price loaded, but the token is too far from it to be one share or ounce each, so neither is shown. */
  gapWithheld?: boolean;
  /** A token of one troy ounce of gold, so it is compared with the gold price, not a share price. */
  gold?: boolean;
  /** USD liquidity across the token's pools on Solana. */
  liquidityUsd?: number | null;
  /** Number of Solana wallets holding the token. */
  holders?: number | null;
  /** US ticker of the share the token tracks, when Par knows it, even if its price didn't load. */
  ticker?: string | null;
  /** The gap as a label, when there's a premium. */
  regime?: Regime | null;
  because?: DislocatedBy | null;
  /** The US market when the page was built. */
  session?: MarketSession | null;
  /** Premium at the last US close: the token then against the share's closing price. */
  gapAtClose?: number | null;
  /** How far the token usually moves while the market is shut. */
  drift?: ClosedDrift | null;
  /** Every token on the same share, this one included, when there's more than one. */
  sameShare?: SameShareToken[];
}

export interface ChartPoint {
  t: number;
  v: number;
}

/** A normalized (base-100) performance series for the comparison chart. */
export interface CompareSeries {
  id: string;
  name: string;
  symbol: string;
  color: string;
  points: ChartPoint[];
  startPrice: number;
  endPrice: number;
  changePct: number;
}

/** Raw price series for a single asset detail chart. */
export interface PriceSeries {
  id: string;
  name: string;
  symbol: string;
  points: ChartPoint[];
  marketCap: ChartPoint[];
  volume: ChartPoint[];
}
