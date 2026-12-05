import type { Metadata } from "next";
import { getAssets } from "@/lib/coingecko";
import MarketsExplorer from "@/components/MarketsExplorer";
import Reveal from "@/components/Reveal";
import type { AssetKind } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Markets — StockChain" };

export default async function MarketsPage({ searchParams }: { searchParams: Promise<{ kind?: string; focus?: string }> }) {
  const kinds: AssetKind[] = ["stock", "etf", "commodity", "crypto"];
  const [sp, results] = await Promise.all([searchParams, Promise.all(kinds.map((k) => getAssets(k).catch(() => [])))]);
  const assets = results.flat();
  const initialKind = kinds.find((k) => k === sp.kind) ?? "all";

  return (
    <div className="wrap" style={{ padding: "48px 24px 72px" }}>
      <Reveal>
        <p className="eyebrow">Tokenized asset explorer</p>
        <h1 className="page-title">Every real-world asset<br />on Solana, versus crypto.</h1>
        <p className="page-sub">
          Stocks, ETFs and commodities tokenized on Solana, compared side by side with the crypto market — same provider, same clock.
        </p>
      </Reveal>
      {/* No Reveal wrapper here: the explorer grows far taller than the
          viewport, so IntersectionObserver would never release it from opacity:0. */}
      <div style={{ marginTop: 28 }}>
        <MarketsExplorer assets={assets} initialKind={initialKind} focusSearch={sp.focus === "search"} />
      </div>
    </div>
  );
}
