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

export interface AssetDetail extends Asset {
  description: string | null;
  website: string | null;
  athChangePct: number | null;
  atlChangePct: number | null;
  athDate: string | null;
  atlDate: string | null;
  fdv: number | null;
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
