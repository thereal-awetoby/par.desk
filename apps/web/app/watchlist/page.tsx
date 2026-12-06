import type { Metadata } from "next";
import { getAssets } from "@/lib/coingecko";
import { KINDS } from "@/lib/home";
import type { Asset } from "@/lib/types";
import PageBand from "@/components/PageBand";
import WatchlistView from "@/components/WatchlistView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Watchlist — Par" };

export default async function WatchlistPage() {
  // The lists never share an asset (see getAssets), so they can simply be joined.
  const lists = await Promise.all(KINDS.map((k) => getAssets(k).catch(() => [] as Asset[])));

  return (
    <>
      <PageBand back="/app" eyebrow="Watchlist" title="Assets you follow" sub="Prices for the assets you add. The list is saved in this browser." />
      <div className="wrap page-body">
        <WatchlistView assets={lists.flat()} />
      </div>
    </>
  );
}
