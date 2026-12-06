import Link from "next/link";
import type { Metadata } from "next";
import { getHomeData, marketChange24h, KINDS } from "@/lib/home";
import { usd } from "@/lib/format";
import { GUIDES } from "@/lib/guides";
import PageBand from "@/components/PageBand";
import MarketHighlights from "@/components/MarketHighlights";
import MarketsExplorer from "@/components/MarketsExplorer";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Markets — Par" };

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" /><path d="m13 6 6 6-6 6" />
    </svg>
  );
}

// The app itself: the market in a few numbers, then every asset in one table.
export default async function AppPage({ searchParams }: { searchParams: Promise<{ kind?: string; q?: string; focus?: string }> }) {
  const [sp, { all, rwaMcap, rwaVolume, rwaCount }] = await Promise.all([searchParams, getHomeData()]);
  // Every list failed to load. app/error.tsx explains and offers a retry, instead of a page of zeros.
  if (all.length === 0) throw new Error("No market data from CoinGecko");
  const rwa = all.filter((a) => a.world === "rwa");
  const crypto = all.filter((a) => a.world === "crypto");
  const change = marketChange24h(rwa);
  // Tokenized assets first. A search from the header covers everything.
  const initialKind = KINDS.find((k) => k === sp.kind) ?? (sp.kind === "all" || sp.q ? "all" : "rwa");
  const guides = GUIDES.filter((g) => typeof g.body === "string").slice(0, 4);

  const summary = (
    <>
      Par tracks {rwaCount} tokenized stocks, ETFs and commodities on Solana. Their combined market cap is {usd(rwaMcap)} across all chains
      {change != null && (
        <>
          , <span className={change >= 0 ? "band-up" : "band-down"}>{change >= 0 ? "up" : "down"} {Math.abs(change).toFixed(1)}%</span> in the last 24 hours
        </>
      )}
      .
    </>
  );

  return (
    <>
      <PageBand back="/" eyebrow="Markets" title="Tokenized assets by market cap" sub={summary}>
        <MarketHighlights rwa={rwa} crypto={crypto} rwaMcap={rwaMcap} rwaVolume={rwaVolume} rwaChange={change} />
      </PageBand>

      <section className="app-table">
        <div className="wrap">
          <MarketsExplorer assets={all} initialKind={initialKind} initialQuery={sp.q ?? ""} focusSearch={sp.focus === "search"} />
        </div>
      </section>

      <section className="app-reads" aria-labelledby="reads-title">
        <div className="wrap">
          <div className="app-head-row">
            <h2 id="reads-title" className="app-h2">Research</h2>
            <Link href="/research" className="app-link">All guides<ArrowIcon /></Link>
          </div>
          <div className="read-cards">
            {guides.map((g) => (
              <Link key={g.slug} href={`/research#${g.slug}`} className="read-card">
                <h3>{g.title}</h3>
                <p>{typeof g.body === "string" ? g.body : ""}</p>
                <span className="read-src">{g.source ? g.source.label : "Par"}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
