import type { AssetKind, UnderlyingQuote } from "@/lib/types";
import { pct, usd } from "@/lib/format";

function fmtAsOf(iso: string): string | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" })} UTC`;
}

/**
 * Token price next to the price of the asset it tracks, and the premium or discount
 * between them. Values come from AssetDetail.underlying and AssetDetail.premiumPct.
 */
export default function UnderlyingPanel({
  kind,
  symbol,
  tokenPrice,
  underlying,
  premiumPct,
}: {
  kind: AssetKind;
  symbol: string;
  tokenPrice: number | null;
  underlying: UnderlyingQuote | null;
  premiumPct: number | null;
}) {
  // A gold fund token is a commodity tracked by a share price, so the quote decides when there is one.
  const basis = underlying?.basis ?? (kind === "commodity" ? "spot" : "share");
  const ref = basis === "spot" ? "spot price" : "share price";
  const refTitle = basis === "spot" ? "Spot price" : "Share price";
  const asOf = underlying?.asOf ? fmtAsOf(underlying.asOf) : null;
  const gap =
    premiumPct == null ? "Not available"
    : Math.abs(premiumPct) < 0.005 ? `Token at the ${ref}`
    : premiumPct > 0 ? `Token above the ${ref}`
    : `Token below the ${ref}`;

  return (
    <section className="card underlying" aria-labelledby="underlying-title">
      <div className="underlying-head">
        <h3 id="underlying-title" className="card-title">Token vs {ref}</h3>
        {asOf && <span className="underlying-asof">{refTitle} as of {asOf}</span>}
      </div>
      <div className="underlying-grid">
        <div className="underlying-cell">
          <div className="stat-lbl">Token price</div>
          <div className="underlying-val">{usd(tokenPrice)}</div>
          <div className="underlying-sub">{symbol.toUpperCase()} token</div>
        </div>
        <div className="underlying-cell">
          <div className="stat-lbl">{underlying ? `${underlying.symbol} ${ref}` : refTitle}</div>
          <div className="underlying-val">{underlying ? usd(underlying.price) : "—"}</div>
          <div className="underlying-sub">{underlying ? underlying.label : "Not available"}</div>
        </div>
        <div className="underlying-cell">
          <div className="stat-lbl">Premium / discount</div>
          <div className="underlying-val">{pct(premiumPct)}</div>
          <div className="underlying-sub">{gap}</div>
        </div>
      </div>
      <p className="underlying-note">Premium / discount = (token price − {ref}) ÷ {ref}</p>
    </section>
  );
}
