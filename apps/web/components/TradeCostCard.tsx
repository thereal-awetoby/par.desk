"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { TRADE_SIZES, type TradeCost } from "@/lib/types";
import { useTradeCost, type TradeQuote } from "@/lib/trade-cost";

/** "$1,000" */
const order = (usd: number) => `$${usd.toLocaleString("en-US")}`;
/** "$998.16" */
const dollars = (v: number) => `$${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
/** "0.09%". A negative cost, more back than was spent, keeps its minus sign. */
const cost = (v: number) => `${v < 0 ? "−" : ""}${Math.abs(v).toFixed(2)}%`;

/** "2.90% below", "0.40% above", "level with" */
function against(v: number): string {
  if (Math.abs(v) < 0.005) return "level with";
  return `${Math.abs(v).toFixed(2)}% ${v > 0 ? "above" : "below"}`;
}

/** Jupiter's fee, as the quotes give it. */
function feeNote(fee: TradeCost["feeBps"] | null): string {
  if (!fee || fee.buy == null || fee.sell == null) return "Jupiter’s fee is included";
  const p = (bps: number) => `${(bps / 100).toFixed(2)}%`;
  if (fee.buy === fee.sell) return fee.buy === 0 ? "Jupiter charged no fee on these swaps" : `Jupiter’s ${p(fee.buy)} fee on each swap is included`;
  return `Jupiter’s fees, ${p(fee.buy)} to buy and ${p(fee.sell)} to sell, are included`;
}

function Row({ usd, q }: { usd: number; q: TradeQuote }) {
  let cells: ReactNode;
  if (q.status === "ready") {
    cells = (
      <>
        <td className="num">{cost(q.cost.eachWayPct)}</td>
        <td className="num edge">{cost(q.cost.roundTripPct)}</td>
        <td className="num hide-mobile">{dollars(q.cost.back)}</td>
      </>
    );
  } else if (q.status === "loading") {
    const skel = <span className="skeleton trade-cost-skel" aria-hidden="true" />;
    cells = (
      <>
        <td className="num">{skel}</td>
        <td className="num edge">{skel}</td>
        <td className="num hide-mobile">{skel}</td>
      </>
    );
  } else {
    // No route, or no quote: the paragraph under the table says which.
    const none = <span className="trade-cost-none">—</span>;
    cells = (
      <>
        <td className="num">{none}</td>
        <td className="num edge">{none}</td>
        <td className="num hide-mobile">{none}</td>
      </>
    );
  }
  return (
    <tr>
      <th scope="row">{order(usd)}</th>
      {cells}
    </tr>
  );
}

/**
 * What it costs to buy the token with USDC on Solana and sell it straight back, for each order size,
 * from Jupiter quotes; and, when Par has the token's gap to its share, where a buy and a sell land
 * against the share once that cost is counted.
 */
export default function TradeCostCard({
  mint,
  symbol,
  volume24h,
  premiumPct,
  reference,
}: {
  mint: string;
  symbol: string;
  /** The token's 24h trading volume in USD, which explains a missing route when it's zero. */
  volume24h: number | null;
  /** The token's gap to its share or spot price, in percent, when Par has one. */
  premiumPct: number | null;
  /** What the gap is measured against, e.g. "NVDA share price". */
  reference: string | null;
}) {
  const { quotes, retry } = useTradeCost(mint);
  const sym = symbol.toUpperCase();
  const first = quotes[0];
  const ready = quotes.flatMap((q) => (q.status === "ready" ? [q.cost] : []));
  const at = ready[0] ? new Date(ready[0].quotedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : null;
  const retryButton = (
    <button type="button" className="btn btn-ghost btn-sm" onClick={retry}>Try again</button>
  );

  let meaning: ReactNode;
  if (first.status === "ready") {
    const c = first.cost;
    let share: string | null = null;
    if (premiumPct != null && reference) {
      const gap = 1 + premiumPct / 100;
      const each = c.eachWayPct / 100;
      const buy = (gap * (1 + each) - 1) * 100;
      const sell = (gap * (1 - each) - 1) * 100;
      share = ` Counting that, buying works out ${against(buy)} the ${reference} and selling ${against(sell)} it.`;
    }
    meaning = (
      <p>
        Buying {order(c.usd)} of {sym} with USDC and selling it straight back returns {dollars(c.back)}, so a trade costs
        about {cost(c.eachWayPct)} each way.{share}
      </p>
    );
  } else if (first.status === "no-route") {
    meaning = (
      <p>
        Jupiter can’t route a {order(TRADE_SIZES[0])} swap for {sym} right now, so there’s no cost to show.
        {volume24h === 0 ? " It didn’t trade at all in the last 24 hours." : null}
      </p>
    );
  } else if (first.status === "busy" || first.status === "failed") {
    meaning = (
      <div className="trade-cost-retry">
        <p>
          {first.status === "busy"
            ? "Jupiter is limiting requests right now, so there’s no quote to show."
            : "The quote from Jupiter didn’t come through."}
        </p>
        {retryButton}
      </div>
    );
  } else {
    meaning = (
      <div aria-hidden="true">
        <span className="skeleton trade-cost-line" />
        <span className="skeleton trade-cost-line short" />
      </div>
    );
  }

  // A larger order with nothing to show, under a smaller one that came through.
  const lateIndex = first.status === "ready" ? quotes.findIndex((q) => q.status !== "ready" && q.status !== "loading") : -1;
  const late = lateIndex > 0 ? { usd: TRADE_SIZES[lateIndex], q: quotes[lateIndex] } : null;
  // Without a quote for the smallest order there's nothing for the table to show.
  const table = first.status === "ready" || first.status === "loading";

  return (
    <section className="card trade-cost" aria-labelledby="trade-cost-title">
      <div className="trade-cost-head">
        <h3 id="trade-cost-title" className="card-title">Cost to trade</h3>
        <span className="trade-cost-at">{at ? `Quoted by Jupiter at ${at}` : "Quotes from Jupiter"}</span>
      </div>
      {table && (
        <table className="data trade-cost-table" aria-busy={quotes.some((q) => q.status === "loading")}>
          <caption className="sr-only">Cost to buy and sell {sym} with USDC on Solana</caption>
          <thead>
            <tr>
              <th scope="col">Order</th>
              <th scope="col" className="num">Each way</th>
              <th scope="col" className="num edge">Round trip</th>
              <th scope="col" className="num hide-mobile">Back after selling</th>
            </tr>
          </thead>
          <tbody>
            {TRADE_SIZES.map((usd, i) => (
              <Row key={usd} usd={usd} q={quotes[i]} />
            ))}
          </tbody>
        </table>
      )}
      <div className="trade-cost-meaning" aria-live="polite">
        {meaning}
        {late &&
          (late.q.status === "no-route" ? (
            <p className="trade-cost-later">Jupiter can’t route a {order(late.usd)} swap for {sym} right now.</p>
          ) : (
            <div className="trade-cost-retry">
              <p>No quote for {order(late.usd)} yet.</p>
              {retryButton}
            </div>
          ))}
      </div>
      <p className="trade-cost-note">
        Round trip: buy with USDC, then sell the same tokens straight back. Each way is half of it. {feeNote(ready[0]?.feeBps ?? null)};
        Solana network fees are extra. <Link href="/research#cost-to-trade">How Par works out the cost</Link>
      </p>
    </section>
  );
}
