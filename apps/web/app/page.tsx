import Link from "next/link";
import type { Metadata } from "next";
import { KIND_LABEL } from "@/lib/coingecko";
import { getHomeData, KIND_BLURB, KINDS } from "@/lib/home";
import { usd, compact, pct } from "@/lib/format";
import type { Asset } from "@/lib/types";
import CompareSection from "@/components/CompareSection";
import TickerStrip from "@/components/TickerStrip";
import Reveal from "@/components/Reveal";
import CountUp from "@/components/CountUp";
import AssetAvatar from "@/components/AssetAvatar";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Par — Tokenized stocks, ETFs & commodities on Solana, vs crypto",
  description:
    "A live dashboard comparing Solana tokenized stocks, ETFs and commodities with crypto. One live chart across both worlds — same data, same clock.",
};

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" /><path d="m13 6 6 6-6 6" />
    </svg>
  );
}

function LiveChip({ asset, className, delay }: { asset: Asset; className: string; delay: number }) {
  const up = (asset.change24h ?? 0) >= 0;
  return (
    <div className={`float-chip ${className}`} style={{ animationDelay: `${delay}s, ${delay + 0.9}s` }}>
      <AssetAvatar src={asset.image} name={asset.name} symbol={asset.symbol} size={34} />
      <div>
        <div className="fc-top">
          <span className="fc-name">{asset.name}</span>
          <span className="fc-sym">{asset.symbol.toUpperCase()}</span>
        </div>
        <div className="fc-bottom">
          <span className="fc-price">{usd(asset.price)}</span>
          <span className={`fc-chg ${up ? "up" : "down"}`}>{pct(asset.change24h)}</span>
        </div>
      </div>
    </div>
  );
}

export default async function LandingPage() {
  const { byKind, ticker, rwaMcap, rwaVolume, rwaCount, cryptoCount } = await getHomeData();

  // floating hero chips: one from each world, preferring well-known ids
  const btc = byKind.crypto.find((a) => a.id === "bitcoin") ?? byKind.crypto[0];
  const sol = byKind.crypto.find((a) => a.id === "solana");
  const gold = byKind.commodity[0];
  const stock = [...byKind.stock].sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0))[0];
  const chips = [btc, gold, stock, sol].filter((a): a is Asset => !!a).slice(0, 3);
  const chipClasses = ["a", "b", "c"];

  return (
    <>
      {/* Hero */}
      <section className="hero l-hero">
        <div className="l-hero-bg" aria-hidden="true" />
        <div className="l-hero-scrim" aria-hidden="true" />
        <div className="wrap">
          <div className="l-hero-grid">
            <div className="hero-copy">
              <p className="eyebrow hero-eyebrow">Solana · Tokenized real-world assets · vs crypto</p>
              <h1 className="hero-title">
                Stocks, gold and bitcoin —<br />on <span className="accent-word">one chain<svg className="uw" viewBox="0 0 120 14" preserveAspectRatio="none" aria-hidden="true"><path d="M3 10 C 28 3, 58 12, 88 6 S 114 9, 117 5" pathLength={100} /></svg></span>.
              </h1>
              <p className="hero-sub">
                Par tracks tokenized stocks, ETFs and commodities minted on Solana alongside the crypto market — same data, same clock, one honest view of both worlds.
              </p>
              <div className="hero-ctas">
                <Link href="/app" className="btn btn-lime">Open the app<ArrowIcon /></Link>
                <Link href="/markets" className="btn btn-ghost-light">Explore markets</Link>
              </div>
              <p className="l-hero-note">Live data via CoinGecko · No signup · Always free</p>
            </div>

            {chips.length > 0 && (
              <div className="l-visual" aria-hidden="true">
                {chips.map((c, i) => (
                  <LiveChip key={c.id} asset={c} className={chipClasses[i % chipClasses.length]} delay={i * 0.18} />
                ))}
              </div>
            )}
          </div>

          <div className="hero-stats">
            <div className="hero-stat"><div className="k">Tokenized RWAs</div><div className="v"><CountUp value={rwaCount} format="int" /></div><div className="d">Stocks · ETFs · Commodities on Solana</div></div>
            <div className="hero-stat"><div className="k">Crypto assets</div><div className="v"><CountUp value={cryptoCount} format="int" /></div><div className="d">Top by market cap</div></div>
            <div className="hero-stat"><div className="k">RWA market cap</div><div className="v"><CountUp value={rwaMcap} /></div><div className="d">All chains, not only Solana</div></div>
            <div className="hero-stat"><div className="k">RWA 24h volume</div><div className="v"><CountUp value={rwaVolume} /></div><div className="d">All venues CoinGecko tracks</div></div>
          </div>
        </div>
      </section>

      <TickerStrip items={ticker} />

      {/* Live chart */}
      <section className="section">
        <div className="wrap">
          <Reveal>
            <div className="section-head center">
              <p className="eyebrow" style={{ justifyContent: "center" }}>The live demo</p>
              <h2 className="section-title">One live chart.<br />Both worlds.</h2>
              <p className="section-lede">
                Every series is indexed to 100, so a tokenized stock and bitcoin can be read on the same scale. This is real data, refreshing as the market moves.
              </p>
            </div>
          </Reveal>
          <Reveal delay={100}>
            <CompareSection defaultDays={30} />
          </Reveal>
          <div style={{ marginTop: 22, textAlign: "center" }}>
            <Link href="/compare" className="btn btn-ghost">Curate your own basket<ArrowIcon /></Link>
          </div>
        </div>
      </section>

      {/* Asset universe */}
      <section className="section" style={{ paddingTop: 24 }}>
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

      {/* Stats band */}
      <section className="section-slim" style={{ paddingTop: 24 }}>
        <div className="wrap">
          <div className="grid-4">
            {KINDS.map((k, i) => {
              const list = byKind[k];
              const mcap = list.reduce((s, a) => s + (a.marketCap ?? 0), 0);
              return (
                <Reveal key={k} delay={i * 60}>
                  <Link href={`/markets?kind=${k}`} className="card stat-card">
                    <div className="eyebrow">{KIND_LABEL[k]}</div>
                    <div className="stat-num">{list.length}</div>
                    <div className="stat-sub">assets · {compact(mcap)} mcap</div>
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

      {/* CTA */}
      <section className="section">
        <div className="wrap">
          <Reveal>
            <div className="cta-panel">
              <p className="eyebrow">The dashboard</p>
              <h2 className="section-title" style={{ textAlign: "center", margin: "10px auto 16px" }}>Both worlds,<br />one chart.</h2>
              <p className="section-lede" style={{ textAlign: "center", margin: "0 auto 30px" }}>
                Explore every tokenized market, open any asset, and line up your own cross-world comparison — live, normalized, honest.
              </p>
              <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
                <Link href="/app" className="btn btn-lime">Open the app<ArrowIcon /></Link>
                <Link href="/compare" className="btn btn-ghost">Compare assets</Link>
                <Link href="/markets" className="btn btn-ghost">Explore markets</Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
