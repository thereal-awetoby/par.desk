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

/** A tokenized asset next to the share it tracks, for the markets page. */
export interface PremiumRow {
  id: string;
  name: string;
  symbol: string;
  image: string | null;
  /** US ticker of the share, e.g. "NVDA". */
  ticker: string;
  /** Token price in USD. */
  price: number;
  /** Latest US share price in USD. */
  share: number;
  /** ((token price − share price) ÷ share price) × 100. */
  premiumPct: number;
  /** ISO time of the share price. */
  asOf: string | null;
}

/** What /api/premiums returns. `available` is false when no Finnhub key is set. */
export interface PremiumsResponse {
  available: boolean;
  /** How many of the largest tokens are compared with their share. */
  limit: number;
  items: PremiumRow[];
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
  /** Underlying real-world price, for tokenized assets. The asset page shows "—" until this is set. */
  underlying?: UnderlyingQuote | null;
  /** ((token price − underlying price) ÷ underlying price) × 100. */
  premiumPct?: number | null;
  /** USD liquidity across the token's pools on Solana. */
  liquidityUsd?: number | null;
  /** Number of Solana wallets holding the token. */
  holders?: number | null;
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
