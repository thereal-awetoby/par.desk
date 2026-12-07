import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getAssetDetail, getAssets, getPriceSeries, KIND_LABEL } from "@/lib/coingecko";
import DetailChart from "@/components/DetailChart";
import AssetAvatar from "@/components/AssetAvatar";
import Sparkline from "@/components/Sparkline";
import BackButton from "@/components/BackButton";
import WatchButton from "@/components/WatchButton";
import UnderlyingPanel from "@/components/UnderlyingPanel";
import SameShareCard from "@/components/SameShareCard";
import TradeCostCard from "@/components/TradeCostCard";
import PriceConverter from "@/components/PriceConverter";
import { USDC_MINT } from "@/lib/jupiter";
import { getMarketExtras } from "@/lib/underlying";
import { usd, compact, pct, num } from "@/lib/format";
import { fmtGap, REGIME_LABEL, regimeTone } from "@/lib/regime";
import GapDot from "@/components/GapDot";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const d = await getAssetDetail(id).catch(() => null);
  return { title: d ? `${d.name} (${d.symbol.toUpperCase()}) — Par` : "Asset — Par" };
}

function stripHtml(html: string | null | undefined): string {
  if (!html) return "";
  return html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}

function fmtDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="stat-cell">
      <div className="lbl">{label}</div>
      <div className="val">{value}</div>
      {sub && <div className="sub">{sub}</div>}
    </div>
  );
}

export default async function AssetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // null means CoinGecko has no such asset. Other failures reach app/error.tsx, which offers a retry.
  const detail = await getAssetDetail(id);
  if (!detail) notFound();

  const [relatedAssets, sparkSeries, extras] = await Promise.all([
    getAssets(detail.kind).catch(() => []),
    getPriceSeries(detail.id, 7).catch(() => null),
    getMarketExtras(detail).catch(() => null),
  ]);
  const d = { ...detail, ...(extras ?? {}) };
  const spark = sparkSeries?.points.map((p) => p.v) ?? [];
  const related = relatedAssets
    .filter((a) => a.id !== d.id)
    .sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0))
    .slice(0, 4);

  const chains = d.platforms.length ? d.platforms : ["—"];
  const moreChains = Math.max(0, chains.length - 4);
  const solanaSub = d.solanaAddress ? "On Solana" : undefined;
  const compareHref = `/compare?ids=${encodeURIComponent([...new Set([d.id, "bitcoin", "solana", "sp500-xstock"])].join(","))}`;
  const description = stripHtml(d.description);
  const tradeCostMint = d.world === "rwa" && d.solanaAddress && d.solanaAddress !== USDC_MINT ? d.solanaAddress : null;
  // The gap to the share, shown under the price and linked to the panel that explains it.
  const gap =
    d.underlying && d.premiumPct != null && d.regime
      ? {
          word: Math.abs(d.premiumPct) < 0.005 ? "" : d.premiumPct > 0 ? "Premium" : "Discount",
          value: fmtGap(d.premiumPct),
          // Gold is compared with the price of gold; everything else with a share.
          ref: d.underlying.basis === "spot" ? "gold" : d.underlying.symbol,
          against: d.underlying.basis === "spot" ? "gold price" : `${d.underlying.symbol} share price`,
          tone: regimeTone(d.regime),
          regime: d.regime,
        }
      : null;

  return (
    <>
      <section className="band">
        <div className="wrap band-inner">
          <div className="band-crumbs">
            <BackButton fallback="/app" />
            <nav className="crumbs" aria-label="Breadcrumb">
              <span className="crumb"><Link href="/app">Markets</Link><span className="sep" aria-hidden="true">/</span></span>
              <span className="crumb"><Link href={`/app?kind=${d.kind}`}>{KIND_LABEL[d.kind] ?? d.kind}</Link><span className="sep" aria-hidden="true">/</span></span>
              <span className="crumb"><span className="on">{d.symbol.toUpperCase()}</span></span>
            </nav>
          </div>

          {/* Head */}
          <div className="detail-head">
            <AssetAvatar src={d.image} name={d.name} symbol={d.symbol} size={56} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <h1 className="detail-name">{d.name} <span className="detail-symbol">{d.symbol.toUpperCase()}</span></h1>
              <div className="detail-tags">
                <span className="badge ink">{KIND_LABEL[d.kind] ?? d.kind}</span>
                {chains.slice(0, 4).map((c) => <span key={c} className="badge muted">{c}</span>)}
                {moreChains > 0 && <span className="badge muted">+{moreChains} more</span>}
                {d.marketCapRank != null && <span className="badge lime">Rank #{d.marketCapRank}</span>}
              </div>
            </div>
            <div className="detail-side">
              <div className="detail-price">
                <span className="big">{usd(d.price)}</span>
                {d.volume === 0 ? (
                  // No trades means the price is the last one traded, so a 24h change would read as live.
                  <span className="detail-change flat">No trades in 24h</span>
                ) : (
                  <span className={`detail-change ${(d.change24h ?? 0) >= 0 ? "up" : "down"}`}>{pct(d.change24h)}<span>24h</span></span>
                )}
              </div>
              {gap && (
                <a
                  className="detail-gap"
                  href="#underlying-title"
                  aria-label={`${REGIME_LABEL[gap.regime]}: ${gap.value} against the ${gap.against}`}
                >
                  <GapDot regime={gap.regime} />
                  <span>
                    {gap.word && `${gap.word} `}<span className="detail-gap-num">{gap.value}</span> vs {gap.ref}
                  </span>
                  <span className="detail-gap-tone">{gap.tone[0].toUpperCase() + gap.tone.slice(1)}</span>
                </a>
              )}
              <WatchButton id={d.id} />
            </div>
          </div>
        </div>
      </section>

      <div className="wrap asset-page page-body">
        {/* An amount of the token in another currency, and the other way round */}
        {d.prices.usd != null && (
          <PriceConverter
            id={d.id}
            symbol={d.symbol}
            name={d.name}
            image={d.image}
            prices={d.prices}
            lastTraded={d.volume === 0}
            costLink={tradeCostMint ? "#trade-cost-title" : null}
          />
        )}

        {/* Token vs underlying, for tokenized assets */}
        {d.world === "rwa" && (
          <UnderlyingPanel
            kind={d.kind}
            symbol={d.symbol}
            tokenPrice={d.price}
            volume24h={d.volume}
            ticker={d.ticker ?? null}
            underlying={d.underlying ?? null}
            premiumPct={d.premiumPct ?? null}
            regime={d.regime ?? null}
            because={d.because ?? null}
            session={d.session ?? null}
            gapAtClose={d.gapAtClose ?? null}
            gapWithheld={d.gapWithheld ?? false}
            gold={d.gold ?? false}
            drift={d.drift ?? null}
          />
        )}

        {/* What a trade costs on Solana, for tokenized assets */}
        {tradeCostMint && (
          <TradeCostCard
            key={tradeCostMint}
            mint={tradeCostMint}
            symbol={d.symbol}
            volume24h={d.volume}
            premiumPct={d.underlying ? d.premiumPct ?? null : null}
            reference={d.underlying ? `${d.underlying.symbol} ${d.underlying.basis === "spot" ? "spot price" : "share price"}` : null}
          />
        )}

        {/* Other tokens on the same share */}
        {d.ticker && d.sameShare && <SameShareCard ticker={d.ticker} currentId={d.id} tokens={d.sameShare} />}

        {/* Chart + stats */}
        <div className="detail-grid">
          <div className="card" style={{ padding: "22px 22px 14px" }}>
            <DetailChart id={d.id} />
          </div>
          <div className="card" style={{ padding: "22px" }}>
            <h3 className="card-title">Market stats</h3>
            <div className="stat-grid">
              <Stat label="Market cap" value={compact(d.marketCap)} />
              <Stat label="24h volume" value={compact(d.volume)} />
              <Stat label="Liquidity" value={compact(d.liquidityUsd)} sub={solanaSub} />
              <Stat label="Holders" value={num(d.holders)} sub={solanaSub} />
              <Stat label="FDV" value={d.fdv ? compact(d.fdv) : "—"} />
              <Stat label="Circulating supply" value={d.supply ? num(d.supply) : "—"} />
              <Stat label="24h high" value={usd(d.high24h)} />
              <Stat label="24h low" value={usd(d.low24h)} />
              <Stat label="All-time high" value={usd(d.ath)} sub={`${fmtDate(d.athDate)} · ${pct(d.athChangePct)}`} />
              <Stat label="All-time low" value={usd(d.atl)} sub={`${fmtDate(d.atlDate)} · ${pct(d.atlChangePct)}`} />
            </div>
          </div>
        </div>

        {/* Performance row */}
        <div className="card" style={{ padding: "18px 22px", marginTop: 20, display: "flex", gap: 28, flexWrap: "wrap" }}>
          {([["24h", d.change24h], ["7d", d.change7d], ["30d", d.change30d]] as const).map(([label, v]) => (
            <div key={label}>
              <div className="stat-lbl">{label}</div>
              <div className="stat-val" style={{ color: (v ?? 0) >= 0 ? "#1e7a46" : "#b3402e" }}>{pct(v)}</div>
            </div>
          ))}
          <div style={{ marginLeft: "auto", minWidth: 220 }}>
            <Sparkline values={spark} width={220} height={44} up={(spark[0] ?? 0) <= (spark[spark.length - 1] ?? 0)} />
            <div className="stat-lbl" style={{ marginTop: 6 }}>7-day trend</div>
          </div>
        </div>

        {/* About */}
        <div className="detail-grid" style={{ marginTop: 20 }}>
          <div className="card" style={{ padding: "22px" }}>
            <h3 className="card-title">About {d.name}</h3>
            {description ? (
              <p className="about-text">
                {description.length > 900 ? description.slice(0, 900) + "…" : description}
              </p>
            ) : (
              <p className="about-text" style={{ color: "var(--muted)" }}>No description available from the data provider yet.</p>
            )}
            {d.website && (
              <a href={d.website} target="_blank" rel="noreferrer" className="btn btn-ghost" style={{ marginTop: 14, display: "inline-flex" }}>Official website ↗</a>
            )}
          </div>
          <div className="card" style={{ padding: "22px" }}>
            <h3 className="card-title">Compare with</h3>
            <p className="about-text" style={{ marginBottom: 14 }}>
              See how {d.symbol.toUpperCase()} moves against crypto and other tokenized assets on one normalized chart.
            </p>
            <Link href={compareHref} className="btn btn-ink" style={{ display: "inline-flex" }}>
              Open in compare
            </Link>
          </div>
        </div>

        {/* Related */}
        {related.length > 0 && (
          <div style={{ marginTop: 32 }}>
            <h3 className="card-title" style={{ marginBottom: 14 }}>More {KIND_LABEL[d.kind].toLowerCase()}</h3>
            <div className="grid-4">
              {related.map((a) => (
                <Link key={a.id} href={`/asset/${encodeURIComponent(a.id)}`} className="card related-card">
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                    <AssetAvatar src={a.image} name={a.name} symbol={a.symbol} size={30} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.name}</div>
                      <div className="asset-tick">{a.symbol.toUpperCase()}</div>
                    </div>
                  </div>
                  <div className="mono" style={{ fontSize: 16, fontVariantNumeric: "tabular-nums" }}>{usd(a.price)}</div>
                  <div style={{ marginTop: 6 }}><span className={`delta ${((a.change24h ?? 0) >= 0) ? "up" : "down"}`} style={{ color: (a.change24h ?? 0) >= 0 ? "#1e7a46" : "#b3402e" }}>{pct(a.change24h)}</span></div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
