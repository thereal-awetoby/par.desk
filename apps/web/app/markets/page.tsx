import type { Metadata } from "next";
import { getAssets } from "@/lib/coingecko";
import MarketsExplorer from "@/components/MarketsExplorer";
import PageBand from "@/components/PageBand";
import type { AssetKind } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Markets — Par" };

export default async function MarketsPage({ searchParams }: { searchParams: Promise<{ kind?: string; focus?: string; q?: string }> }) {
  const kinds: AssetKind[] = ["stock", "etf", "commodity", "crypto"];
  const [sp, results] = await Promise.all([searchParams, Promise.all(kinds.map((k) => getAssets(k).catch(() => [])))]);
  const assets = results.flat();
  const initialKind = kinds.find((k) => k === sp.kind) ?? "all";

  return (
    <>
      <PageBand
        back="/app"
        eyebrow="Tokenized asset explorer"
        title={<>Every real-world asset<br />on Solana, versus crypto.</>}
        sub="Stocks, ETFs and commodities tokenized on Solana, compared side by side with the crypto market — same provider, same clock."
      />
      {/* No Reveal wrapper here: the explorer grows far taller than the
          viewport, so IntersectionObserver would never release it from opacity:0. */}
      <div className="wrap page-body">
        <MarketsExplorer assets={assets} initialKind={initialKind} initialQuery={sp.q ?? ""} focusSearch={sp.focus === "search"} />
      </div>
    </>
  );
}
