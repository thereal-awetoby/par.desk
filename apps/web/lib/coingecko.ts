import { cached } from "./cache";
import type { Asset, AssetDetail, AssetKind, ChartPoint, PriceSeries } from "./types";

const BASE = "https://api.coingecko.com/api/v3";
const KEY = process.env.COINGECKO_API_KEY;

function authHeaders(): Record<string, string> {
  // Demo keys go in x-cg-demo-api-key; pro keys would use x-cg-pro-api-key. We accept either.
  const headers: Record<string, string> = {};
  if (KEY) {
    if (KEY.startsWith("CG-")) headers["x-cg-pro-api-key"] = KEY;
    else headers["x-cg-demo-api-key"] = KEY;
  }
  return headers;
}

async function cgGet<T>(path: string, params: Record<string, string | number>): Promise<T> {
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  let res = await fetch(url.toString(), { headers: authHeaders(), cache: "no-store" });
  if (res.status === 429) {
    await new Promise((r) => setTimeout(r, 1800));
    res = await fetch(url.toString(), { headers: authHeaders(), cache: "no-store" });
  }
  if (!res.ok) throw new Error(`CoinGecko ${path} → HTTP ${res.status}`);
  return (await res.json()) as T;
}

/** CoinGecko category id → our kind. */
export const KIND_CATEGORY: Record<AssetKind, string | null> = {
  stock: "tokenized-stock",
  etf: "tokenized-exchange-traded-funds-etfs",
  commodity: "tokenized-commodities",
  crypto: null,
};

export const KIND_LABEL: Record<AssetKind, string> = {
  stock: "Stocks",
  etf: "ETFs",
  commodity: "Commodities",
  crypto: "Crypto",
};

/** Best-effort primary chain for well-known crypto, so rows can show a badge without extra calls. */
const KNOWN_CHAINS: Record<string, string> = {
  bitcoin: "Bitcoin",
  ethereum: "Ethereum",
  solana: "Solana",
  "binancecoin": "BNB Chain",
  "bnb-chain": "BNB Chain",
  ripple: "XRP Ledger",
  cardano: "Cardano",
  avalanche: "Avalanche",
  chainlink: "Ethereum",
  polkadot: "Polkadot",
  "matic-network": "Polygon",
  "tron": "Tron",
  dogecoin: "Dogecoin",
  "shiba-inu": "Ethereum",
  litecoin: "Litecoin",
  "uniswap": "Ethereum",
  "bitcoin-cash": "Bitcoin Cash",
  stellar: "Stellar",
  "near": "NEAR",
  aptos: "Aptos",
  sui: "Sui",
  "cosmos": "Cosmos",
  "internet-computer": "ICP",
  "arbitrum": "Arbitrum",
  optimism: "Optimism",
  "the-open-network": "TON",
  monero: "Monero",
};

interface CgMarket {
  id: string;
  symbol: string;
  name: string;
  image: string | null;
  current_price: number | null;
  market_cap: number | null;
  total_volume: number | null;
  high_24h: number | null;
  low_24h: number | null;
  price_change_percentage_24h_in_currency: number | null;
  price_change_percentage_7d_in_currency: number | null;
  price_change_percentage_30d_in_currency: number | null;
  ath: number | null;
  atl: number | null;
  circulating_supply: number | null;
  total_supply: number | null;
  market_cap_rank: number | null;
  last_updated: string | null;
  sparkline_in_7d?: { price: number[] } | null;
}

function mapMarket(m: CgMarket, kind: AssetKind): Asset {
  const isCrypto = kind === "crypto";
  const platforms = isCrypto
    ? KNOWN_CHAINS[m.id]
      ? [KNOWN_CHAINS[m.id]]
      : []
    : ["solana"];
  const categories = isCrypto ? ["Crypto"] : [KIND_LABEL[kind]];
  return {
    id: m.id,
    symbol: m.symbol,
    name: m.name,
    image: m.image,
    price: m.current_price,
    marketCap: m.market_cap,
    volume: m.total_volume,
    change24h: m.price_change_percentage_24h_in_currency ?? null,
    change7d: m.price_change_percentage_7d_in_currency ?? null,
    change30d: m.price_change_percentage_30d_in_currency ?? null,
    high24h: m.high_24h,
    low24h: m.low_24h,
    ath: m.ath,
    atl: m.atl,
    supply: m.circulating_supply ?? m.total_supply ?? null,
    marketCapRank: m.market_cap_rank,
    spark: m.sparkline_in_7d?.price ?? [],
    kind,
    world: isCrypto ? "crypto" : "rwa",
    platforms,
    categories,
    lastUpdated: m.last_updated,
  };
}

const LIST_TTL = 5 * 60 * 1000;

export async function getAssets(kind: AssetKind): Promise<Asset[]> {
  return cached(`assets:${kind}`, LIST_TTL, async () => {
    if (kind === "crypto") {
      const data = await cgGet<CgMarket[]>("/coins/markets", {
        vs_currency: "usd",
        order: "market_cap_desc",
        per_page: 50,
        sparkline: "true",
        price_change_percentage: "24h,7d,30d",
      });
      return data.filter((m) => m && m.id).map((m) => mapMarket(m, "crypto"));
    }
    const cat = KIND_CATEGORY[kind];
    if (!cat) return [];
    const data = await cgGet<CgMarket[]>("/coins/markets", {
      vs_currency: "usd",
      category: cat,
      platforms: "solana",
      per_page: 100,
      sparkline: "true",
      price_change_percentage: "24h,7d,30d",
      order: "market_cap_desc",
    });
    return data.filter((m) => m && m.id).map((m) => mapMarket(m, kind));
  });
}

interface CgCoin {
  id: string;
  symbol: string;
  name: string;
  image: { large?: string; small?: string } | null;
  categories: string[] | null;
  description: { en?: string } | null;
  links: { homepage?: (string | null)[] } | null;
  platforms: Record<string, string | null> | null;
  market_data: {
    current_price?: { usd?: number | null } | null;
    market_cap?: { usd?: number | null } | null;
    total_volume?: { usd?: number | null } | null;
    high_24h?: { usd?: number | null } | null;
    low_24h?: { usd?: number | null } | null;
    price_change_percentage_24h?: number | null;
    price_change_percentage_7d?: number | null;
    price_change_percentage_30d?: number | null;
    ath?: { usd?: number | null } | null;
    ath_change_percentage?: { usd?: number | null } | null;
    ath_date?: { usd?: string | null } | null;
    atl?: { usd?: number | null } | null;
    atl_change_percentage?: { usd?: number | null } | null;
    atl_date?: { usd?: string | null } | null;
    circulating_supply?: number | null;
    total_supply?: number | null;
    fully_diluted_valuation?: { usd?: number | null } | null;
    last_updated?: string | null;
    market_cap_rank?: number | null;
  } | null;
}

function guessKind(categories: string[] | null, platforms: Record<string, string | null> | null): AssetKind {
  const cats = (categories ?? []).map((c) => c.toLowerCase());
  if (cats.some((c) => c.includes("tokenized stock") || c === "tokenized stocks")) return "stock";
  if (cats.some((c) => c.includes("etf"))) return "etf";
  if (cats.some((c) => c.includes("commodit") || c.includes("gold") || c.includes("silver") || c.includes("treasur") || c.includes("uranium"))) return "commodity";
  // default: if it lives on solana and has tokenized/rwa markers -> stock, else crypto
  const rwa = cats.some((c) => c.includes("tokenized") || c.includes("real world") || c.includes("rwa") || c.includes("xstock") || c.includes("bstock") || c.includes("ondo"));
  if (rwa) return "stock";
  const hasSol = platforms ? Object.keys(platforms).includes("solana") : false;
  if (hasSol) return "stock";
  return "crypto";
}

export async function getAssetDetail(id: string): Promise<AssetDetail | null> {
  return cached(`asset:${id}`, 10 * 60 * 1000, async () => {
    const d = await cgGet<CgCoin>(`/coins/${id}`, {
      localization: "false",
      tickers: "false",
      market_data: "true",
      community_data: "false",
      developer_data: "false",
      sparkline: "false",
    });
    const md = d.market_data ?? {};
    const platformsMap = d.platforms ?? {};
    const platforms = Object.keys(platformsMap).filter(Boolean).map((p) => (p === "solana" ? "Solana" : p));
    const kind = guessKind(d.categories ?? null, platformsMap);
    const world: Asset["world"] = kind === "crypto" ? "crypto" : "rwa";
    const descRaw = d.description?.en ?? "";
    const description = descRaw ? descRaw.replace(/<[^>]+>/g, "").slice(0, 600) : null;
    const website = d.links?.homepage?.find((h) => typeof h === "string" && h.trim()) ?? null;
    return {
      id: d.id,
      symbol: d.symbol,
      name: d.name,
      image: d.image?.large ?? d.image?.small ?? null,
      price: md.current_price?.usd ?? null,
      marketCap: md.market_cap?.usd ?? null,
      volume: md.total_volume?.usd ?? null,
      change24h: md.price_change_percentage_24h ?? null,
      change7d: md.price_change_percentage_7d ?? null,
      change30d: md.price_change_percentage_30d ?? null,
      high24h: md.high_24h?.usd ?? null,
      low24h: md.low_24h?.usd ?? null,
      ath: md.ath?.usd ?? null,
      atl: md.atl?.usd ?? null,
      supply: md.circulating_supply ?? md.total_supply ?? null,
      marketCapRank: md.market_cap_rank ?? null,
      spark: [],
      kind,
      world,
      platforms,
      categories: d.categories ?? [],
      lastUpdated: md.last_updated ?? null,
      description,
      website,
      athChangePct: md.ath_change_percentage?.usd ?? null,
      atlChangePct: md.atl_change_percentage?.usd ?? null,
      athDate: md.ath_date?.usd ?? null,
      atlDate: md.atl_date?.usd ?? null,
      fdv: md.fully_diluted_valuation?.usd ?? null,
    };
  });
}

interface CgChart {
  id?: string;
  symbol?: string;
  name?: string;
  prices: [number, number][];
  market_caps: [number, number][];
  total_volumes: [number, number][];
}

function downsample(points: ChartPoint[], max = 180): ChartPoint[] {
  if (points.length <= max) return points;
  const step = points.length / max;
  const out: ChartPoint[] = [];
  for (let i = 0; i < max; i++) {
    const idx = Math.floor(i * step);
    out.push(points[idx]);
  }
  out.push(points[points.length - 1]);
  return out;
}

export async function getPriceSeries(id: string, days: number): Promise<PriceSeries | null> {
  return cached(`price:${id}:${days}`, 5 * 60 * 1000, async () => {
    const d = await cgGet<CgChart>(`/coins/${id}/market_chart`, { vs_currency: "usd", days });
    const map = (arr: [number, number][] | undefined): ChartPoint[] =>
      downsample((arr ?? []).map(([t, v]) => ({ t, v })));
    return {
      id: d.id ?? id,
      name: d.name ?? id,
      symbol: d.symbol ?? id,
      points: map(d.prices),
      marketCap: map(d.market_caps),
      volume: map(d.total_volumes),
    };
  });
}

/** Normalized (base-100) multi-asset performance for the comparison chart. */
export async function getCompareSeries(ids: string[], days: number): Promise<{
  series: import("./types").CompareSeries[];
  days: number;
}> {
  const series = await Promise.all(
    ids.map(async (id) => {
      const ps = await getPriceSeries(id, days).catch(() => null);
      if (!ps || ps.points.length < 2) return null;
      const pts = ps.points;
      const base = pts[0].v || 1;
      const norm: ChartPoint[] = pts.map((p) => ({ t: p.t, v: (p.v / base) * 100 }));
      const startPrice = pts[0].v;
      const endPrice = pts[pts.length - 1].v;
      const changePct = ((endPrice - startPrice) / startPrice) * 100;
      return { ps, rid: id, norm, startPrice, endPrice, changePct };
    })
  );
  // market_chart carries no metadata, so enrich name/symbol from the asset lists (cached)
  const lists = await Promise.all((["stock", "etf", "commodity", "crypto"] as AssetKind[]).map((k) => getAssets(k).catch(() => [] as Asset[])));
  const meta = new Map<string, Asset>();
  for (const a of lists.flat()) if (!meta.has(a.id)) meta.set(a.id, a);

  // Colors go by position in `ids`, so two lines never share a color (a hash of the id could
  // collide) and hiding a line in the legend leaves the others unchanged. The first five are
  // the easiest to tell apart, which covers the default basket.
  const palette = ["#D8FF3E", "#5EC8F8", "#FF8A5C", "#B794F6", "#4ADE80", "#F472B6", "#FACC15", "#7DD3FC"];
  const out = series
    .filter((s): s is NonNullable<typeof s> => !!s)
    .map((s) => {
      const color = palette[ids.indexOf(s.rid) % palette.length];
      const m = meta.get(s.rid);
      return {
        id: s.rid,
        name: m?.name ?? s.ps.name ?? s.rid,
        symbol: m?.symbol ?? s.ps.symbol ?? s.rid.toUpperCase(),
        color,
        points: s.norm,
        startPrice: s.startPrice,
        endPrice: s.endPrice,
        changePct: s.changePct,
      };
    });
  return { series: out, days };
}
