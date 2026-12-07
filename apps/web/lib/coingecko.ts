import { cached } from "./cache";
import type { Asset, AssetDetail, AssetKind, ChartPoint, PriceSeries } from "./types";

// COINGECKO_API_KEY is optional: without it the keyless public API is used, with lower limits.
// Paid keys, hackathon keys included, go to pro-api.coingecko.com in x-cg-pro-api-key; free Demo
// keys go to api.coingecko.com in x-cg-demo-api-key. The two look alike, so requests start on the
// paid host and switch once, for the life of the server, if CoinGecko answers that it's a Demo key.
const KEY = process.env.COINGECKO_API_KEY?.trim() || undefined;
type Plan = "demo" | "pro";
const state = globalThis as unknown as { __coingeckoPlan?: Plan };

function request(path: string, params: Record<string, string | number>, timeoutMs: number, plan: Plan): Promise<Response> {
  const pro = !!KEY && plan === "pro";
  const url = new URL((pro ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3") + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  const headers: Record<string, string> = !KEY ? {} : pro ? { "x-cg-pro-api-key": KEY } : { "x-cg-demo-api-key": KEY };
  return fetch(url.toString(), { headers, cache: "no-store", signal: AbortSignal.timeout(timeoutMs) });
}

/** A CoinGecko response with an error status. */
class CoinGeckoError extends Error {
  readonly status: number;
  constructor(path: string, status: number) {
    super(`CoinGecko ${path} → HTTP ${status}`);
    this.status = status;
  }
}

async function cgGet<T>(
  path: string,
  params: Record<string, string | number> = {},
  { timeoutMs = 12_000, retry = true }: { timeoutMs?: number; retry?: boolean } = {},
): Promise<T> {
  let plan: Plan = state.__coingeckoPlan ?? "pro";
  const get = () => request(path, params, timeoutMs, plan);
  let res = await get();
  if (KEY && (res.status === 400 || res.status === 401)) {
    // Error 10010 means a paid key reached the Demo host, 10011 a Demo key reached the paid host.
    // Compared with the plan this request used, so requests already in flight also repeat once.
    const body = await res.text().catch(() => "");
    const right: Plan | null = /\b10010\b/.test(body) ? "pro" : /\b10011\b/.test(body) ? "demo" : null;
    if (right && right !== plan) {
      state.__coingeckoPlan = plan = right;
      res = await get();
    }
  }
  if (res.status === 429 && retry) {
    await new Promise((r) => setTimeout(r, 1800));
    res = await get();
  }
  if (!res.ok) throw new CoinGeckoError(path, res.status);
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

/** Tokenized kinds, most specific first. CoinGecko can put one token in several of these
 *  categories (a gold fund in ETFs and commodities, an index fund in stocks and ETFs);
 *  it is listed once, under the first kind here. */
const RWA_KINDS: AssetKind[] = ["commodity", "etf", "stock"];

/** Best-effort primary chain for well-known crypto, so rows can show a badge without extra calls. */
const KNOWN_CHAINS: Record<string, string> = {
  bitcoin: "Bitcoin",
  ethereum: "Ethereum",
  solana: "Solana",
  "binancecoin": "BNB Chain",
  "bnb-chain": "BNB Chain",
  ripple: "XRP Ledger",
  cardano: "Cardano",
  "avalanche-2": "Avalanche",
  chainlink: "Ethereum",
  polkadot: "Polkadot",
  "matic-network": "Polygon",
  "polygon-ecosystem-token": "Polygon",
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
  "hedera-hashgraph": "Hedera",
  hyperliquid: "Hyperliquid",
  "ethereum-classic": "Ethereum Classic",
  zcash: "Zcash",
  algorand: "Algorand",
};

/** Display names for CoinGecko asset platform ids. Others are title-cased from the id. */
const CHAIN_NAMES: Record<string, string> = {
  solana: "Solana",
  ethereum: "Ethereum",
  "binance-smart-chain": "BNB Chain",
  "arbitrum-one": "Arbitrum",
  base: "Base",
  "polygon-pos": "Polygon",
  avalanche: "Avalanche",
  "optimistic-ethereum": "Optimism",
  tron: "Tron",
  xdai: "Gnosis",
  sui: "Sui",
  "the-open-network": "TON",
};

function chainName(id: string): string {
  return CHAIN_NAMES[id] ?? id.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

/** Names of the networks a token is issued on, Solana first. */
function chainNames(platforms: Record<string, string | null> | null | undefined): string[] {
  const ids = Object.keys(platforms ?? {}).filter(Boolean);
  ids.sort((a, b) => Number(b === "solana") - Number(a === "solana"));
  return ids.map(chainName);
}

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

function mapMarket(m: CgMarket, kind: AssetKind, platforms: string[]): Asset {
  const isCrypto = kind === "crypto";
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

interface CgListCoin {
  id: string;
  platforms?: Record<string, string | null> | null;
}

/** Coin id → its Solana mint address and network names (Solana first), for every coin on Solana.
 *  The full coin list is one large response, so it is kept for a day. */
function getSolanaCoins(): Promise<Map<string, { address: string; chains: string[] }>> {
  return cached("coins:solana", 24 * 60 * 60 * 1000, async () => {
    const list = await cgGet<CgListCoin[]>("/coins/list", { include_platform: "true" }, { timeoutMs: 30_000 });
    const out = new Map<string, { address: string; chains: string[] }>();
    for (const c of list) {
      const address = c?.platforms?.solana;
      if (c?.id && address) out.set(c.id, { address, chains: chainNames(c.platforms) });
    }
    return out;
  });
}

/** A coin's Solana mint address, or null if it has none or the coin list didn't load. */
export async function getSolanaAddress(id: string): Promise<string | null> {
  const coins = await getSolanaCoins().catch(() => null);
  return coins?.get(id)?.address ?? null;
}

// CoinGecko's RWA data groups the tokens of every issuer under the stock, fund or commodity they
// track: "NVIDIA" lists NVDAx, NVDAon and the rest. Par uses it to find the share of a token
// whose name doesn't say which one it is.
interface CgRwa {
  id?: string;
  symbol?: string;
  name?: string;
  asset_type?: string;
}
interface CgRwaDetail extends CgRwa {
  tokens?: { id?: string }[] | null;
}

const RWA_TTL = 24 * 60 * 60 * 1000;
// When the RWA data can't be loaded, Par stops asking for a quarter of an hour.
const rwaState = globalThis as unknown as { __rwaDownUntil?: number };

/** Every RWA CoinGecko tracks, or null while the list can't be loaded. */
async function getRwaList(): Promise<CgRwa[] | null> {
  if ((rwaState.__rwaDownUntil ?? 0) > Date.now()) return null;
  try {
    const list = await cached("rwas:list", RWA_TTL, () => cgGet<CgRwa[]>("/rwas/list"));
    return Array.isArray(list) ? list : null;
  } catch {
    rwaState.__rwaDownUntil = Date.now() + 15 * 60 * 1000;
    return null;
  }
}

/** Coin ids CoinGecko lists as tokens of one RWA. */
function getRwaTokenIds(rwaId: string): Promise<Set<string>> {
  return cached(`rwas:tokens:${rwaId}`, RWA_TTL, async () => {
    const r = await cgGet<CgRwaDetail>(`/rwas/${encodeURIComponent(rwaId)}`, { tokens: "true" });
    return new Set((r.tokens ?? []).map((t) => t?.id).filter((id): id is string => !!id));
  });
}

const NAME_NOISE = new Set(["inc", "corp", "corporation", "co", "company", "holdings", "group", "ltd", "limited", "plc", "the", "class", "ordinary", "shares", "common", "stock"]);

/** A company or token name reduced to the words that identify it: "CURRENC Group Inc." → "currenc". */
function nameKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !NAME_NOISE.has(w))
    .join(" ");
}

/**
 * The ticker of the listed stock or fund a token is a version of, from CoinGecko's RWA data. RWAs
 * whose symbol or name matches the token are checked for the token's coin id, so a match is
 * CoinGecko's own grouping, not a guess. Null for commodities, for tokens CoinGecko hasn't grouped,
 * and while the RWA data can't be loaded. Kept for a day.
 */
export function getRwaTicker(coin: { id: string; name: string; symbol: string }): Promise<string | null> {
  return cached(`rwa-ticker:${coin.id}`, RWA_TTL, async () => {
    const list = await getRwaList();
    // Thrown rather than returned, so the miss isn't kept and the next request asks again.
    if (!list) throw new Error("CoinGecko RWA list unavailable");
    const symbol = coin.symbol.trim().toLowerCase();
    const name = nameKey(coin.name);
    const candidates = list
      .filter((r) => (r.asset_type === "stock" || r.asset_type === "etf") && r.id && r.symbol)
      .filter((r) => r.symbol!.toLowerCase() === symbol || (!!name && nameKey(r.name ?? "") === name))
      .slice(0, 3);
    for (const r of candidates) {
      const ids = await getRwaTokenIds(r.id!).catch(() => null);
      if (ids?.has(coin.id)) return r.symbol!.toUpperCase();
    }
    return null;
  }).catch(() => null);
}

/** A tokenized category: `assets` holds the coins with a Solana address, the ones Par lists, and
 *  `ids` every coin in the category on any chain. If the address list can't be loaded, `assets`
 *  comes back unfiltered rather than empty. */
function getCategory(kind: AssetKind): Promise<{ assets: Asset[]; ids: Set<string> }> {
  return cached(`category:${kind}`, LIST_TTL, async () => {
    const cat = KIND_CATEGORY[kind];
    if (!cat) return { assets: [], ids: new Set<string>() };
    const [data, solana] = await Promise.all([
      cgGet<CgMarket[]>("/coins/markets", {
        vs_currency: "usd",
        category: cat,
        // Largest page CoinGecko serves. The category spans every chain, and the Solana
        // tokens are picked out below, so a smaller page would drop the lower-ranked ones.
        per_page: 250,
        sparkline: "true",
        price_change_percentage: "24h,7d,30d",
        order: "market_cap_desc",
      }),
      getSolanaCoins().catch(() => null),
    ]);
    const rows = data.filter((m) => m && m.id);
    return {
      assets: rows.filter((m) => !solana || solana.has(m.id)).map((m) => mapMarket(m, kind, solana?.get(m.id)?.chains ?? [])),
      ids: new Set(rows.map((m) => m.id)),
    };
  });
}

function getCategoryAssets(kind: AssetKind): Promise<Asset[]> {
  return getCategory(kind).then((c) => c.assets);
}

/** How many coins the Crypto list holds. */
const CRYPTO_COUNT = 50;

/** CoinGecko categories whose coins are not crypto on Par: dollar stablecoins, and tokenized
 *  funds, treasuries and gold, on any chain. The categories behind Par's own lists count too. */
const NOT_CRYPTO_CATEGORIES = ["stablecoins", "tokenized-products", "tokenized-treasuries"];

/** Tokenized assets that rank among the largest coins but sit in none of those categories.
 *  Figure Heloc is a pool of US home equity loans. */
const NOT_CRYPTO_IDS = ["figure-heloc"];

/** Ids of every coin in a category, among its largest 250. Kept for an hour. */
function getCategoryIds(category: string): Promise<Set<string>> {
  return cached(`ids:${category}`, 60 * 60 * 1000, async () => {
    const data = await cgGet<{ id: string }[]>("/coins/markets", {
      vs_currency: "usd",
      category,
      per_page: 250,
      order: "market_cap_desc",
    });
    return new Set(data.filter((m) => m && m.id).map((m) => m.id));
  });
}

/** Ids of the tokenized gold coins on any chain, among the largest 250 in CoinGecko's category. Kept for an hour. */
export function getGoldTokenIds(): Promise<Set<string>> {
  return getCategoryIds("tokenized-gold");
}

/** A coin's price in US dollars and in troy ounces of gold, both from one CoinGecko response. */
export interface GoldQuote {
  usd: number;
  xau: number;
}

/** The named coins priced in dollars and in ounces of gold, which CoinGecko quotes as XAU. Both prices
 *  come from one response, so they belong together. CoinGecko updates the gold rate every minute. */
export async function getGoldQuotes(ids: string[]): Promise<Map<string, GoldQuote>> {
  const list = [...new Set(ids)].sort();
  if (list.length === 0) return new Map();
  return cached(`gold:${list.join(",")}`, 60 * 1000, async () => {
    const data = await cgGet<Record<string, { usd?: number | null; xau?: number | null } | undefined>>("/simple/price", {
      ids: list.join(","),
      vs_currencies: "usd,xau",
    });
    const out = new Map<string, GoldQuote>();
    for (const id of list) {
      const p = data?.[id];
      if (p && typeof p.usd === "number" && p.usd > 0 && typeof p.xau === "number" && p.xau > 0) out.set(id, { usd: p.usd, xau: p.xau });
    }
    return out;
  });
}

/** The largest coins by market cap, before anything is left out (see getAssets). */
function getCryptoAssets(): Promise<Asset[]> {
  return cached("category:crypto", LIST_TTL, async () => {
    const data = await cgGet<CgMarket[]>("/coins/markets", {
      vs_currency: "usd",
      order: "market_cap_desc",
      // Twice the list's size, as stablecoins and tokenized assets fill many of the top places.
      per_page: CRYPTO_COUNT * 2,
      sparkline: "true",
      price_change_percentage: "24h,7d,30d",
    });
    return data.filter((m) => m && m.id).map((m) => mapMarket(m, "crypto", KNOWN_CHAINS[m.id] ? [KNOWN_CHAINS[m.id]] : []));
  });
}

/** Assets of one kind. The lists never share an asset: see RWA_KINDS. Crypto is the largest coins
 *  without stablecoins and tokenized assets on any chain; a category that fails to load leaves
 *  out nothing rather than failing the list. */
export async function getAssets(kind: AssetKind): Promise<Asset[]> {
  if (kind === "crypto") {
    const none = new Set<string>();
    const [list, ...sets] = await Promise.all([
      getCryptoAssets(),
      ...RWA_KINDS.map((k) => getCategory(k).then((c) => c.ids, () => none)),
      ...NOT_CRYPTO_CATEGORIES.map((c) => getCategoryIds(c).catch(() => none)),
    ]);
    const skip = new Set<string>(NOT_CRYPTO_IDS);
    for (const ids of sets as Set<string>[]) for (const id of ids) skip.add(id);
    return list.filter((a) => !skip.has(a.id)).slice(0, CRYPTO_COUNT);
  }
  const i = RWA_KINDS.indexOf(kind);
  const [list, before] = await Promise.all([
    getCategoryAssets(kind),
    Promise.all(RWA_KINDS.slice(0, Math.max(i, 0)).map((k) => getCategoryAssets(k).catch(() => [] as Asset[]))),
  ]);
  const taken = new Set(before.flat().map((a) => a.id));
  return list.filter((a) => !taken.has(a.id));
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
    /** Keyed by every currency CoinGecko quotes: usd, eur, ngn, btc and so on. */
    current_price?: Record<string, number | null | undefined> | null;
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

/** Kind from CoinGecko's category names, checked in the same order as RWA_KINDS so a token
 *  gets the same kind here as in the lists. Anything else, including RWA-sector crypto such as ONDO, is crypto. */
function guessKind(categories: string[] | null): AssetKind {
  const cats = (categories ?? []).map((c) => c.toLowerCase());
  const has = (...keys: string[]) => cats.some((c) => keys.some((k) => c.includes(k)));
  if (has("tokenized commodit", "tokenized gold", "tokenized silver")) return "commodity";
  if (has("tokenized exchange-traded fund", "tokenized etf")) return "etf";
  if (has("tokenized stock", "xstocks")) return "stock";
  return "crypto";
}

/** Asset detail, or null if CoinGecko has no coin with this id. Other failures throw. */
export async function getAssetDetail(id: string): Promise<AssetDetail | null> {
  return cached(`asset:${id}`, 2 * 60 * 1000, async () => {
    let d: CgCoin;
    try {
      d = await cgGet<CgCoin>(`/coins/${encodeURIComponent(id)}`, {
        localization: "false",
        tickers: "false",
        market_data: "true",
        community_data: "false",
        developer_data: "false",
        sparkline: "false",
      });
    } catch (e) {
      if (e instanceof CoinGeckoError && e.status === 404) return null;
      throw e;
    }
    const md = d.market_data ?? {};
    const platformsMap = d.platforms ?? {};
    const chains = chainNames(platformsMap);
    const platforms = chains.length ? chains : KNOWN_CHAINS[d.id] ? [KNOWN_CHAINS[d.id]] : [];
    const kind = guessKind(d.categories ?? null);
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
      solanaAddress: platformsMap.solana || null,
      prices: Object.fromEntries(
        Object.entries(md.current_price ?? {}).filter((e): e is [string, number] => typeof e[1] === "number" && e[1] > 0),
      ),
    };
  });
}

interface CgOnchain<A> {
  data?: { attributes?: A | null } | null;
}

function toNumber(v: unknown): number | null {
  const n = typeof v === "string" && v.trim() ? Number(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) ? n : null;
}

/** Liquidity (USD in the token's Solana pools) and holder count, from CoinGecko's on-chain data.
 *  Either value can be null; throws only when both requests fail. */
export async function getSolanaTokenStats(address: string): Promise<{ liquidityUsd: number | null; holders: number | null }> {
  return cached(`onchain:solana:${address}`, 5 * 60 * 1000, async () => {
    const path = `/onchain/networks/solana/tokens/${encodeURIComponent(address)}`;
    const opts = { timeoutMs: 5000, retry: false };
    const [token, info] = await Promise.allSettled([
      cgGet<CgOnchain<{ total_reserve_in_usd?: string | null }>>(path, {}, opts),
      cgGet<CgOnchain<{ holders?: { count?: number | null } | null }>>(`${path}/info`, {}, opts),
    ]);
    if (token.status === "rejected" && info.status === "rejected") throw token.reason;
    return {
      liquidityUsd: token.status === "fulfilled" ? toNumber(token.value.data?.attributes?.total_reserve_in_usd) : null,
      holders: info.status === "fulfilled" ? toNumber(info.value.data?.attributes?.holders?.count) : null,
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

/** Token prices as CoinGecko returns them, hourly for 2 to 90 days, with no thinning: for reading
 *  the price at a given hour. Null if CoinGecko has no coin with this id. Kept for ten minutes. */
export async function getPriceHistory(id: string, days: number): Promise<ChartPoint[] | null> {
  return cached(`history:${id}:${days}`, 10 * 60 * 1000, async () => {
    let d: CgChart;
    try {
      d = await cgGet<CgChart>(`/coins/${encodeURIComponent(id)}/market_chart`, { vs_currency: "usd", days });
    } catch (e) {
      if (e instanceof CoinGeckoError && e.status === 404) return null;
      throw e;
    }
    return (d.prices ?? []).filter(([t, v]) => Number.isFinite(t) && Number.isFinite(v)).map(([t, v]) => ({ t, v }));
  });
}

/** Price, market cap and volume history, or null if CoinGecko has no coin with this id. Other failures throw. */
export async function getPriceSeries(id: string, days: number): Promise<PriceSeries | null> {
  return cached(`price:${id}:${days}`, 5 * 60 * 1000, async () => {
    let d: CgChart;
    try {
      d = await cgGet<CgChart>(`/coins/${encodeURIComponent(id)}/market_chart`, { vs_currency: "usd", days });
    } catch (e) {
      if (e instanceof CoinGeckoError && e.status === 404) return null;
      throw e;
    }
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
