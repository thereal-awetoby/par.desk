"use client";
import Link from "next/link";
import { fmtPremium, usePremiums } from "@/lib/premiums";
import { usd } from "@/lib/format";
import AssetAvatar from "./AssetAvatar";

/** The tokens furthest from the share they track, as a card in the markets highlights.
 *  Hidden when there are no share prices to compare with. */
export default function PremiumGaps() {
  const premiums = usePremiums();
  if (premiums.status === "off" || premiums.status === "failed") return null;
  const rows =
    premiums.status === "ready"
      ? [...premiums.rows].sort((a, b) => Math.abs(b.premiumPct) - Math.abs(a.premiumPct)).slice(0, 5)
      : null;
  if (rows && rows.length === 0) return null;

  return (
    <section className="hl-card hl-gaps" aria-labelledby="hl-gaps" aria-busy={rows ? undefined : true}>
      <div className="hl-head">
        <h2 id="hl-gaps">Widest gaps</h2>
        <span>Token vs share price</span>
      </div>
      <ul className="hl-list">
        {rows
          ? rows.map((r) => (
              <li key={r.id}>
                <Link href={`/asset/${encodeURIComponent(r.id)}`} title={`Token ${usd(r.price)}, ${r.ticker} share ${usd(r.share)}`}>
                  <AssetAvatar src={r.image} name={r.name} symbol={r.symbol} size={26} />
                  <span className="hl-name">{r.name}</span>
                  <span className="hl-vs">{r.premiumPct >= 0 ? "above" : "below"} {r.ticker}</span>
                  <span className="hl-gap">{fmtPremium(r.premiumPct)}</span>
                </Link>
              </li>
            ))
          : Array.from({ length: 5 }, (_, i) => (
              <li key={i}>
                <div className="hl-skel">
                  <span className="chart-skel hl-skel-av" />
                  <span className="chart-skel hl-skel-name" />
                  <span className="chart-skel hl-skel-num" />
                </div>
              </li>
            ))}
      </ul>
    </section>
  );
}
