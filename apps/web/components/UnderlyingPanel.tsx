import Link from "next/link";
import type { AssetKind, ClosedDrift, MarketSession, UnderlyingQuote } from "@/lib/types";
import { compact, usd } from "@/lib/format";
import { fmtGap, REGIME_LABEL, type DislocatedBy, type Regime } from "@/lib/regime";
import { nyClock, nyDayName } from "@/lib/market-hours";
import GapDot from "./GapDot";

function fmtAsOf(iso: string): string | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" })} UTC`;
}

/** "$997.71" */
function dollars(v: number): string {
  return `$${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** The day the last session closed, as a possessive: "Friday’s", "today’s". */
function closeDay(session: MarketSession, now: number): string {
  const day = nyDayName(session.lastClose, now);
  return day === "today" ? "today’s" : `${day}’s`;
}

/** What the gap means for someone buying the token, in one or two plain sentences. */
function meaning({
  pct, regime, because, symbol, ticker, ref, session, volume24h, now,
}: {
  pct: number; regime: Regime; because: DislocatedBy | null; symbol: string; ticker: string; ref: string;
  session: MarketSession | null; volume24h: number | null; now: number;
}): string {
  const worth = dollars(1000 / (1 + pct / 100));
  // Gold tokens are measured against the price of gold, not a share.
  const spot = ref === "spot price";
  const what = spot ? "gold" : "the share";
  const market = spot ? "Gold’s market" : "The US market";
  // Backpack tokens carry the share's own ticker, so "$1,000 of NVDA buys … of NVDA" needs the word token.
  const token = symbol === ticker ? `the ${symbol} token` : symbol;
  const lead = `At ${fmtGap(pct)}, $1,000 of ${token} buys about ${worth} of ${spot ? "gold" : ticker} at the ${ref}.`;
  switch (regime) {
    case "tight":
      return `${lead} That’s within what trading costs on Solana, so the token is in line with ${what}.`;
    case "mild-premium":
      return `${lead} Buyers are paying a little more than ${what} is worth.`;
    case "mild-discount":
      return `${lead} Sellers are taking a little less than ${what} is worth.`;
    case "wide-premium":
      return `${lead} Buyers are paying well over the share price.`;
    case "wide-discount":
      return `${lead} The token trades well under the share price.`;
    case "dislocated":
      if (because === "thin") {
        // With no trades at all, "$1,000 buys …" would describe a price nobody can trade at.
        return volume24h === 0
          ? `The token didn’t trade in the last 24 hours, so this gap uses its listed price, not a price you could buy or sell it at.`
          : `${lead} The token traded ${volume24h != null ? `$${compact(volume24h)}` : "very little"} in the last 24 hours, so its price may not be one you could buy or sell at.`;
      }
      return session
        ? `${lead} ${market} is closed, so the ${ref} is ${closeDay(session, now)} close and the gap shows how far the token has moved since. Trading resumes ${nyDayName(session.nextOpen, now)} at ${nyClock(session.nextOpen)}.`
        : lead;
  }
}

/**
 * Token price next to the price of the share it tracks, the premium or discount between them with
 * its label and what it means for a buyer, and how the gap behaves while the US market is closed.
 */
export default function UnderlyingPanel({
  kind,
  symbol,
  tokenPrice,
  volume24h,
  ticker,
  underlying,
  premiumPct,
  regime,
  because,
  session,
  gapAtClose,
  drift,
  gapWithheld,
  gold,
}: {
  kind: AssetKind;
  symbol: string;
  tokenPrice: number | null;
  volume24h: number | null;
  /** The share Par knows the token tracks, even when its price didn't load. */
  ticker: string | null;
  underlying: UnderlyingQuote | null;
  premiumPct: number | null;
  regime: Regime | null;
  because: DislocatedBy | null;
  session: MarketSession | null;
  gapAtClose: number | null;
  drift: ClosedDrift | null;
  /** The share or gold price loaded, but the token is too far from it to be one share or ounce each. */
  gapWithheld: boolean;
  /** A token of one troy ounce of gold, compared with the gold price. */
  gold: boolean;
}) {
  const now = Date.now();
  // A gold fund token is a commodity tracked by a share price, so the quote decides when there is one.
  const basis = underlying?.basis ?? (gold || (kind === "commodity" && !ticker) ? "spot" : "share");
  const ref = basis === "spot" ? "spot price" : "share price";
  const refTitle = basis === "spot" ? "Spot price" : "Share price";
  const asOf = underlying?.asOf ? fmtAsOf(underlying.asOf) : null;
  const sym = symbol.toUpperCase();
  const gapWord =
    premiumPct == null ? null
    : Math.abs(premiumPct) < 0.005 ? `Token at the ${ref}`
    : premiumPct > 0 ? `Token above the ${ref}`
    : `Token below the ${ref}`;

  // Why there's no premium, when there isn't one.
  const missing =
    gapWithheld && gold ? `This token’s price is too far from the gold price to be one troy ounce per token, so Par doesn’t show a premium for it.`
    : gapWithheld && ticker ? `This token’s price is too far from the ${ticker} share price to be one share per token, so Par doesn’t show a premium for it.`
    : !underlying && gold ? `The gold price isn’t available right now, so there’s no premium to show.`
    : !underlying && ticker ? `The ${ticker} share price isn’t available right now, so there’s no premium to show.`
    : !underlying ? `Par has no ${ref} for this token, so there’s no premium to show. Share prices cover xStocks, Ondo and Backpack Securities tokens, and gold tokens are compared with the gold price.`
    : premiumPct == null || !regime ? `The token’s price isn’t available right now, so there’s no premium to show.`
    : null;

  if (missing || !underlying || premiumPct == null || !regime) {
    return (
      <section className="card underlying underlying-empty" aria-labelledby="underlying-title">
        <h3 id="underlying-title" className="card-title">Token vs {ref}</h3>
        <p className="underlying-missing">{missing}</p>
      </section>
    );
  }

  // How the gap now compares with the gap at the last close.
  const trend =
    gapAtClose == null ? null
    : Math.abs(Math.abs(premiumPct) - Math.abs(gapAtClose)) < 0.05 ? "about the same"
    : Math.abs(premiumPct) > Math.abs(gapAtClose) ? "wider"
    : "narrower";
  const gapTitle = Math.abs(premiumPct) < 0.005 ? "Premium / discount" : premiumPct > 0 ? "Premium" : "Discount";

  return (
    <section className="card underlying" aria-labelledby="underlying-title">
      <div className="underlying-head">
        <h3 id="underlying-title" className="card-title">Token vs {ref}</h3>
        <div className="underlying-meta">
          <span className="gap-pill">
            <GapDot regime={regime} />
            {REGIME_LABEL[regime]}
          </span>
          {asOf && <span className="underlying-asof">{refTitle} as of {asOf}</span>}
        </div>
      </div>

      <div className="underlying-grid">
        <div className="underlying-cell underlying-gap">
          <div className="stat-lbl">{gapTitle}</div>
          <div className="underlying-val big">{fmtGap(premiumPct)}</div>
          <div className="underlying-sub">{gapWord}</div>
        </div>
        <div className="underlying-cell">
          <div className="stat-lbl">Token price</div>
          <div className="underlying-val">{usd(tokenPrice)}</div>
          <div className="underlying-sub">{sym} token</div>
        </div>
        <div className="underlying-cell">
          <div className="stat-lbl">{underlying.symbol} {ref}</div>
          <div className="underlying-val">{usd(underlying.price)}</div>
          <div className="underlying-sub">{underlying.label}</div>
        </div>
      </div>

      <div className="underlying-meaning">
        <p>{meaning({ pct: premiumPct, regime, because, symbol: sym, ticker: underlying.symbol, ref, session, volume24h, now })}</p>
      </div>

      {session && !gold && (
        <div className="underlying-hours" aria-label="The gap and US market hours">
          <div className="underlying-cell">
            <div className="stat-lbl">US market</div>
            <div className="hours-val">{session.open ? "Open" : "Closed"}</div>
            <div className="underlying-sub">
              {session.open && session.closesAt
                ? `Closes ${nyClock(session.closesAt)}`
                : `Opens ${nyDayName(session.nextOpen, now)} ${nyClock(session.nextOpen)}`}
            </div>
          </div>
          <div className="underlying-cell">
            <div className="stat-lbl">Gap at {closeDay(session, now)} close</div>
            <div className="hours-val">{gapAtClose == null ? "—" : fmtGap(gapAtClose)}</div>
            <div className="underlying-sub">
              {gapAtClose == null ? "Not enough token price history" : `Now ${fmtGap(premiumPct)}, ${trend}`}
            </div>
          </div>
          <div className="underlying-cell">
            <div className="stat-lbl">Token moves while closed</div>
            <div className="hours-val">
              {drift?.overnightPct != null
                ? `${drift.overnightPct.toFixed(2)}% a night`
                : drift?.weekendPct != null
                  ? `${drift.weekendPct.toFixed(2)}% a weekend`
                  : "—"}
            </div>
            <div className="underlying-sub">
              {drift == null
                ? "Not enough token price history"
                : drift.overnightPct != null && drift.weekendPct != null
                  ? `${drift.weekendPct.toFixed(2)}% a weekend. Medians, last ${drift.days} days`
                  : `Median, last ${drift.days} days`}
            </div>
          </div>
        </div>
      )}

      <p className="underlying-note">
        Premium / discount = (token price − {ref}) ÷ {ref}. <Link href="/research#gap-labels">How Par labels the gap</Link>
      </p>
    </section>
  );
}
