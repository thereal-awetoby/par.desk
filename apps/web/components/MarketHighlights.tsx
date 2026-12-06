import Link from "next/link";
import type { Asset } from "@/lib/types";
import { marketIndex } from "@/lib/home";
import { usd } from "@/lib/format";
import AssetAvatar from "./AssetAvatar";
import WorldsChart from "./WorldsChart";
import PremiumGaps from "./PremiumGaps";

function Change({ v }: { v: number | null }) {
  if (v == null) return <span className="hl-ch">—</span>;
  return <span className={`hl-ch ${v >= 0 ? "up" : "down"}`}>{v >= 0 ? "▲" : "▼"} {Math.abs(v).toFixed(1)}%</span>;
}

function Row({ a, value }: { a: Asset; value: string }) {
  return (
    <li>
      <Link href={`/asset/${encodeURIComponent(a.id)}`}>
        <AssetAvatar src={a.image} name={a.name} symbol={a.symbol} size={26} />
        <span className="hl-name">{a.name}</span>
        <span className="hl-num">{value}</span>
        <Change v={a.change24h} />
      </Link>
    </li>
  );
}

/** The cards at the top of the markets page: the market in one chart, the most traded tokens, the biggest
 *  gainers, and the tokens furthest from their shares. */
export default function MarketHighlights({
  rwa,
  crypto,
  rwaMcap,
  rwaVolume,
  rwaChange,
}: {
  rwa: Asset[];
  crypto: Asset[];
  rwaMcap: number;
  rwaVolume: number;
  rwaChange: number | null;
}) {
  const traded = [...rwa].filter((a) => (a.volume ?? 0) > 0).sort((a, b) => (b.volume ?? 0) - (a.volume ?? 0)).slice(0, 5);
  const movers = [...rwa].filter((a) => a.change24h != null).sort((a, b) => (b.change24h ?? 0) - (a.change24h ?? 0)).slice(0, 5);
  const allUp = movers.length > 0 && movers.every((a) => (a.change24h ?? 0) > 0);

  return (
    <div className="highlights">
      <section className="hl-card hl-market" aria-label="Tokenized market">
        <div className="hl-figs">
          <div>
            <div className="hl-v">{usd(rwaMcap)} <Change v={rwaChange} /></div>
            <div className="hl-k">Tokenized market cap</div>
          </div>
          <div>
            <div className="hl-v">{usd(rwaVolume)}</div>
            <div className="hl-k">24h volume</div>
          </div>
          <Link href="/compare" className="hl-more">Compare<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg></Link>
        </div>
        <WorldsChart tokenized={marketIndex(rwa)} crypto={marketIndex(crypto)} />
      </section>

      <section className="hl-card" aria-labelledby="hl-traded">
        <div className="hl-head">
          <h2 id="hl-traded">Most traded</h2>
          <span>24h volume</span>
        </div>
        <ul className="hl-list">
          {traded.map((a) => <Row key={a.id} a={a} value={usd(a.volume)} />)}
        </ul>
      </section>

      <section className="hl-card" aria-labelledby="hl-gainers">
        <div className="hl-head">
          <h2 id="hl-gainers">{allUp ? "Top gainers" : "Best performers"}</h2>
          <span>24h</span>
        </div>
        <ul className="hl-list">
          {movers.map((a) => <Row key={a.id} a={a} value={usd(a.price)} />)}
        </ul>
      </section>

      <PremiumGaps />
    </div>
  );
}
