import { getAssets } from "./coingecko";
import type { Asset, AssetKind } from "./types";

export const KINDS: AssetKind[] = ["stock", "etf", "commodity", "crypto"];

export const KIND_BLURB: Record<AssetKind, string> = {
  stock: "Tokenized equities — NVIDIA, Tesla, Apple — minted on Solana.",
  etf: "Index and sector funds packaged as on-chain tokens.",
  commodity: "Gold, silver and more, held as tokens you can transfer 24/7.",
  crypto: "The native market these RWAs are being compared against.",
};

export interface HomeData {
  byKind: Record<AssetKind, Asset[]>;
  all: Asset[];
  ticker: Asset[];
  /** Market cap and 24h volume of the tokenized stocks, ETFs and commodities listed, counted across every chain they're issued on. */
  rwaMcap: number;
  rwaVolume: number;
  rwaCount: number;
  cryptoCount: number;
  topMover: Asset | undefined;
}

export async function getHomeData(): Promise<HomeData> {
  const lists = await Promise.all(KINDS.map((k) => getAssets(k).catch(() => [] as Asset[])));
  const byKind = Object.fromEntries(KINDS.map((k, i) => [k, lists[i]])) as Record<AssetKind, Asset[]>;
  const all = lists.flat();
  const rwa = all.filter((a) => a.world === "rwa");

  const rwaMcap = rwa.reduce((s, a) => s + (a.marketCap ?? 0), 0);
  const rwaVolume = rwa.reduce((s, a) => s + (a.volume ?? 0), 0);
  const rwaCount = rwa.length;
  const cryptoCount = all.length - rwa.length;

  // ticker: interleave top-volume assets across kinds
  const ticker: Asset[] = [];
  const perKind = KINDS.map((k) => [...byKind[k]].sort((a, b) => (b.volume ?? 0) - (a.volume ?? 0)).slice(0, 4));
  for (let i = 0; i < 14; i++) {
    const bucket = i % KINDS.length;
    const item = perKind[bucket][Math.floor(i / KINDS.length)];
    if (item && !ticker.some((t) => t.id === item.id)) ticker.push(item);
  }

  const topMover = [...all].sort((a, b) => Math.abs(b.change24h ?? 0) - Math.abs(a.change24h ?? 0))[0];

  return { byKind, all, ticker, rwaMcap, rwaVolume, rwaCount, cryptoCount, topMover };
}
