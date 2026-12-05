import Link from "next/link";
import type { Metadata } from "next";
import { KIND_LABEL } from "@/lib/coingecko";
import { getHomeData, KINDS } from "@/lib/home";
import { usd, pct } from "@/lib/format";
import CompareSection from "@/components/CompareSection";
import TickerStrip from "@/components/TickerStrip";
import CountUp from "@/components/CountUp";
import AssetAvatar from "@/components/AssetAvatar";
import Sparkline from "@/components/Sparkline";
import PageBand from "@/components/PageBand";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard — Par" };

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" /><path d="m13 6 6 6-6 6" />
    </svg>
  );
}

// The app itself: no pitch, the numbers first. The landing page (/) does the explaining.
export default async function AppPage() {
  const { byKind, ticker, rwaMcap, rwaVolume, rwaCount, cryptoCount, topMover } = await getHomeData();

  const moverSpark = topMover?.spark ?? [];
  const moverSparkUp = moverSpark.length >= 2
    ? moverSpark[0] <= moverSpark[moverSpark.length - 1]
    : (topMover?.change24h ?? 0) >= 0;

  return (
    <>
      <PageBand
        back="/"
        eyebrow="Dashboard"
        title="Tokenized assets vs crypto"
        sub={`${rwaCount} tokenized stocks, ETFs and commodities on Solana, next to the top ${cryptoCount} crypto assets.`}
      >
        <div className="hero-stats">
          <div className="hero-stat"><div className="k">Tokenized RWAs</div><div className="v"><CountUp value={rwaCount} format="int" /></div><div className="d">Stocks · ETFs · Commodities on Solana</div></div>
          <div className="hero-stat"><div className="k">Crypto assets</div><div className="v"><CountUp value={cryptoCount} format="int" /></div><div className="d">Top by market cap</div></div>
          <div className="hero-stat"><div className="k">RWA market cap</div><div className="v"><CountUp value={rwaMcap} /></div><div className="d">All chains, not only Solana</div></div>
          <div className="hero-stat"><div className="k">RWA 24h volume</div><div className="v"><CountUp value={rwaVolume} /></div><div className="d">All venues CoinGecko tracks</div></div>
        </div>
      </PageBand>

      <TickerStrip items={ticker} />

      {/* Live chart */}
      <section className="app-chart">
        <div className="wrap">
          <CompareSection defaultDays={30} />
        </div>
      </section>

      {/* By type */}
      <section className="section-slim">
        <div className="wrap">
          <div className="app-head-row">
            <h2 className="app-h2">Top assets by type</h2>
            <Link href="/markets" className="app-link">All markets<ArrowIcon /></Link>
          </div>
          <div className="worlds">
            {KINDS.map((k) => {
              const list = [...byKind[k]].sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0)).slice(0, 3);
              const mcap = byKind[k].reduce((s, a) => s + (a.marketCap ?? 0), 0);
              return (
                <Link key={k} href={`/markets?kind=${k}`} className="world-card">
                  <div className="world-top">
                    <span className="world-kicker">{KIND_LABEL[k]}</span>
                    <span className="world-count">{byKind[k].length}</span>
                  </div>
                  <p className="world-mcap">{usd(mcap)} market cap</p>
                  <div className="world-list">
                    {list.map((a) => (
                      <div key={a.id} className="world-row">
                        <AssetAvatar src={a.image} name={a.name} symbol={a.symbol} size={24} />
                        <span className="world-name">{a.name}</span>
                        <span className="world-price">{usd(a.price)}</span>
                        <span className={`delta ${((a.change24h ?? 0) >= 0) ? "up" : "down"}`} style={(a.change24h ?? 0) >= 0 ? { color: "#1e7a46" } : { color: "#b3402e" }}>{pct(a.change24h)}</span>
                      </div>
                    ))}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Biggest mover */}
      {topMover && (
        <section className="section-slim" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="card mover-card">
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <AssetAvatar src={topMover.image} name={topMover.name} symbol={topMover.symbol} size={44} />
                <div>
                  <p className="eyebrow" style={{ marginBottom: 6 }}>Biggest mover · 24h</p>
                  <h3 style={{ fontFamily: "var(--serif)", fontSize: 26, fontWeight: 560, margin: "0 0 4px", lineHeight: 1.1 }}>{topMover.name}</h3>
                  <p style={{ color: "var(--muted)", fontSize: 14 }}>
                    {topMover.world === "rwa" ? `Tokenized on Solana · ${KIND_LABEL[topMover.kind]}` : "Crypto native"}
                  </p>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                {moverSpark.length >= 2 && (
                  <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
                    <Sparkline values={moverSpark} up={moverSparkUp} />
                  </div>
                )}
                <div className="mono" style={{ fontSize: 22, fontVariantNumeric: "tabular-nums" }}>{usd(topMover.price)}</div>
                <div className={`delta ${(topMover.change24h ?? 0) >= 0 ? "up" : "down"}`} style={{ fontSize: 15, fontWeight: 600, color: (topMover.change24h ?? 0) >= 0 ? "#1e7a46" : "#b3402e" }}>{pct(topMover.change24h)}</div>
              </div>
              <Link href={`/asset/${encodeURIComponent(topMover.id)}`} className="btn btn-ink" style={{ gridColumn: "1 / -1", justifySelf: "start" }}>View asset</Link>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
