import Link from "next/link";
import type { Metadata } from "next";
import { KIND_LABEL } from "@/lib/coingecko";
import { getHomeData, KIND_BLURB, KINDS } from "@/lib/home";
import { usd, compact, pct } from "@/lib/format";
import CompareSection from "@/components/CompareSection";
import TickerStrip from "@/components/TickerStrip";
import Reveal from "@/components/Reveal";
import CountUp from "@/components/CountUp";
import AssetAvatar from "@/components/AssetAvatar";
import Sparkline from "@/components/Sparkline";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard — Par" };

export default async function AppPage() {
  const { byKind, ticker, rwaMcap, rwaVolume, rwaCount, cryptoCount, topMover } = await getHomeData();

  const moverSpark = topMover?.spark ?? [];
  const moverSparkUp = moverSpark.length >= 2
    ? moverSpark[0] <= moverSpark[moverSpark.length - 1]
    : (topMover?.change24h ?? 0) >= 0;

  return (
    <>
      {/* Hero */}
      <section className="hero">
        <div className="wrap">
          <div className="hero-inner">
            <div className="hero-copy">
              <p className="eyebrow hero-eyebrow">Solana · tokenized real-world assets · vs crypto</p>
              <h1 className="hero-title">
                Stocks, gold and bitcoin —<br />on <span className="accent-word">one chart</span>.
              </h1>
              <p className="hero-sub">
                Par tracks tokenized stocks, ETFs and commodities on Solana alongside crypto, so you can see how the two worlds actually move — same data, same clock, one honest view.
              </p>
              <div className="hero-ctas">
                <Link href="/markets" className="btn btn-lime">Explore markets</Link>
                <Link href="/compare" className="btn btn-ghost-light">Compare assets</Link>
              </div>
            </div>
            <div className="hero-stats">
              <div className="hero-stat"><div className="k">Tokenized RWAs</div><div className="v"><CountUp value={rwaCount} format="int" /></div><div className="d">Stocks · ETFs · Commodities on Solana</div></div>
              <div className="hero-stat"><div className="k">Crypto assets</div><div className="v"><CountUp value={cryptoCount} format="int" /></div><div className="d">Top by market cap</div></div>
              <div className="hero-stat"><div className="k">RWA market cap</div><div className="v"><CountUp value={rwaMcap} /></div><div className="d">All chains, not only Solana</div></div>
              <div className="hero-stat"><div className="k">RWA 24h volume</div><div className="v"><CountUp value={rwaVolume} /></div><div className="d">All venues CoinGecko tracks</div></div>
            </div>
          </div>

          <CompareSection defaultDays={30} />
        </div>
      </section>

      <TickerStrip items={ticker} />

      {/* Stats band */}
      <section className="section-slim">
        <div className="wrap">
          <div className="grid-4">
            {KINDS.map((k) => {
              const list = byKind[k];
              const mcap = list.reduce((s, a) => s + (a.marketCap ?? 0), 0);
              return (
                <Link key={k} href={`/markets?kind=${k}`} className="card stat-card">
                  <div className="eyebrow">{KIND_LABEL[k]}</div>
                  <div className="stat-num">{list.length}</div>
                  <div className="stat-sub">assets · {compact(mcap)} mcap</div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Worlds */}
      <section className="section">
        <div className="wrap">
          <Reveal>
            <div className="section-head">
              <div>
                <p className="eyebrow">The asset universe</p>
                <h2 className="section-title">Two worlds,<br />one ledger.</h2>
              </div>
              <p className="section-lede">
                Real-world assets are being minted as tokens on Solana — equities, funds and commodities that settle in seconds and trade 24/7, next to the crypto native market.
              </p>
            </div>
          </Reveal>
          <div className="worlds">
            {KINDS.map((k, i) => {
              const list = [...byKind[k]].sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0)).slice(0, 3);
              return (
                <Reveal key={k} delay={i * 70}>
                  <Link href={`/markets?kind=${k}`} className="world-card">
                    <div className="world-top">
                      <span className="world-kicker">{KIND_LABEL[k]}</span>
                      <span className="world-count">{byKind[k].length}</span>
                    </div>
                    <p className="world-blurb">{KIND_BLURB[k]}</p>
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
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="band-dark">
        <div className="wrap">
          <Reveal>
            <p className="eyebrow" style={{ color: "var(--accent)" }}>How it works</p>
            <h2 style={{ fontFamily: "var(--serif)", fontSize: "clamp(28px,4vw,44px)", fontWeight: 560, letterSpacing: "-0.02em", margin: "10px 0 40px", maxWidth: 640 }}>
              From a brokerage account to a wallet balance.
            </h2>
          </Reveal>
          <div className="steps">
            {[
              { n: "01", t: "An issuer wraps the asset", d: "A stock, ETF or commodity is tokenized — each token backed 1:1 by the real thing, held in custody." },
              { n: "02", t: "It settles on Solana", d: "Transfers clear in under a second for fractions of a cent, and the tokens trade around the clock." },
              { n: "03", t: "You watch both worlds", d: "Par lines tokenized RWAs up against crypto on the same chart, so relative moves are impossible to miss." },
            ].map((s, i) => (
              <Reveal key={s.n} delay={i * 90}>
                <div className="step">
                  <div className="step-num">{s.n}</div>
                  <h3>{s.t}</h3>
                  <p>{s.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Movers strip */}
      {topMover && (
        <section className="section-slim">
          <div className="wrap">
            <Reveal>
              <div className="card mover-card">
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <AssetAvatar src={topMover.image} name={topMover.name} symbol={topMover.symbol} size={44} />
                  <div>
                    <p className="eyebrow" style={{ marginBottom: 6 }}>Biggest mover · 24h</p>
                    <h3 style={{ fontFamily: "var(--serif)", fontSize: 26, fontWeight: 560, margin: "0 0 4px", lineHeight: 1.1 }}>{topMover.name}</h3>
                    <p style={{ color: "var(--muted)", fontSize: 14 }}>
                      {topMover.world === "rwa" ? "Tokenized on Solana" : "Crypto native"} · {KIND_LABEL[topMover.kind]}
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
            </Reveal>
          </div>
        </section>
      )}
    </>
  );
}
