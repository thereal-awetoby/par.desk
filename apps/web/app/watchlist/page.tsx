import type { Metadata } from "next";
import { getAssets } from "@/lib/coingecko";
import { KINDS } from "@/lib/home";
import type { Asset } from "@/lib/types";
import Reveal from "@/components/Reveal";
import WatchlistView from "@/components/WatchlistView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Watchlist — StockChain" };

export default async function WatchlistPage() {
  const lists = await Promise.all(KINDS.map((k) => getAssets(k).catch(() => [] as Asset[])));
  // An asset can appear in more than one list; the first one wins, so tokenized kinds come before crypto.
  const byId = new Map<string, Asset>();
  for (const a of lists.flat()) if (!byId.has(a.id)) byId.set(a.id, a);

  return (
    <div className="wrap" style={{ padding: "48px 24px 72px" }}>
      <Reveal>
        <p className="eyebrow">Watchlist</p>
        <h1 className="page-title">Assets you follow</h1>
        <p className="page-sub">Prices for the assets you add. The list is saved in this browser.</p>
      </Reveal>
      <div style={{ marginTop: 28 }}>
        <WatchlistView assets={[...byId.values()]} />
      </div>
    </div>
  );
}
