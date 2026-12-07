"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Asset, AssetKind, PremiumRow } from "@/lib/types";
import { removeWatch, useWatchlist, watchlistIsSaved } from "@/lib/watchlist";
import { gapTitle, usePremiums, type Premiums } from "@/lib/premiums";
import { fmtGap, REGIME_LABEL } from "@/lib/regime";
import { usd } from "@/lib/format";
import AssetAvatar from "./AssetAvatar";
import Sparkline from "./Sparkline";
import GapDot from "./GapDot";

const KIND_BADGE: Record<AssetKind, string> = { stock: "Stock", etf: "ETF", commodity: "Cmdty", crypto: "Crypto" };

/** Assets outside the market lists are fetched one by one. */
type Extra = Asset | "loading" | "missing";

function Delta({ v }: { v: number | null }) {
  if (v == null) return <span className="delta flat">—</span>;
  const up = v >= 0;
  return <span className={`delta ${up ? "up" : "down"}`}>{up ? "▲" : "▼"} {Math.abs(v).toFixed(2)}%</span>;
}

/** A token's gap to its share, or for gold to the gold price, with its label. Crypto has neither, so its cell stays empty. */
function Gap({ a, row, state }: { a: Asset; row: PremiumRow | undefined; state: Premiums }) {
  if (a.world !== "rwa" || state.status === "off") return null;
  if (state.status === "loading") return <span className="skeleton prem-skel" aria-hidden="true" />;
  if (!row) return <span className="delta flat">—</span>;
  return (
    <span className="prem" title={gapTitle(row)}>
      <GapDot regime={row.regime} />
      <span className="sr-only">{REGIME_LABEL[row.regime]}, </span>
      {fmtGap(row.premiumPct)}
    </span>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

function RemoveButton({ id, name }: { id: string; name: string }) {
  return (
    <button type="button" className="icon-btn wl-remove" aria-label={`Remove ${name} from watchlist`} title="Remove" onClick={() => removeWatch(id)}>
      <CloseIcon />
    </button>
  );
}

function AssetRow({ a, premium, premiums }: { a: Asset; premium: PremiumRow | undefined; premiums: Premiums }) {
  return (
    <li className="wl-row">
      <Link href={`/asset/${encodeURIComponent(a.id)}`} className="wl-asset">
        <AssetAvatar src={a.image} name={a.name} symbol={a.symbol} size={34} />
        <span className="wl-names">
          <span className="asset-name">{a.name}</span>
          <span className="asset-tick">{a.symbol.toUpperCase()}</span>
        </span>
      </Link>
      <span className="wl-type">
        <span className={`badge ${a.world === "rwa" ? "ink" : "lime"}`}>{KIND_BADGE[a.kind]}</span>
      </span>
      <span className="wl-num wl-price">
        {usd(a.price)}
        <span className="wl-chg-sm"><Delta v={a.change24h} /></span>
        {a.world === "rwa" && premium && <span className="wl-chg-sm"><Gap a={a} row={premium} state={premiums} /></span>}
      </span>
      {premiums.status !== "off" && <span className="wl-num wl-gap"><Gap a={a} row={premium} state={premiums} /></span>}
      <span className="wl-num wl-24h"><Delta v={a.change24h} /></span>
      <span className="wl-num wl-7d"><Delta v={a.change7d} /></span>
      <span className="wl-spark"><Sparkline values={a.spark} width={96} height={30} /></span>
      <RemoveButton id={a.id} name={a.name} />
    </li>
  );
}

export default function WatchlistView({ assets }: { assets: Asset[] }) {
  const ids = useWatchlist();
  const premiums = usePremiums(ids);
  const premiumById = premiums.status === "ready" ? premiums.byId : null;
  const byId = useMemo(() => new Map(assets.map((a) => [a.id, a])), [assets]);
  const [extra, setExtra] = useState<Record<string, Extra>>({});

  const missing = useMemo(
    () => (ids ?? []).filter((id) => !byId.has(id) && !(id in extra)),
    [ids, byId, extra]
  );

  useEffect(() => {
    if (missing.length === 0) return;
    setExtra((prev) => ({ ...prev, ...Object.fromEntries(missing.map((id) => [id, "loading" as const])) }));
    for (const id of missing) {
      fetch(`/api/asset/${encodeURIComponent(id)}`)
        .then((r) => (r.ok ? (r.json() as Promise<{ asset?: Asset }>) : null))
        .then((j) => setExtra((prev) => ({ ...prev, [id]: j?.asset ?? "missing" })))
        .catch(() => setExtra((prev) => ({ ...prev, [id]: "missing" })));
    }
  }, [missing]);

  if (ids === null) {
    return (
      <div aria-busy="true" aria-label="Loading watchlist">
        {[0, 1, 2].map((i) => <div key={i} className="skeleton skel-row" />)}
      </div>
    );
  }

  const unsaved = watchlistIsSaved() ? null : (
    <p className="wl-unsaved" role="status">This browser is blocking site storage, so this list will be gone when you reload or close the tab.</p>
  );

  if (ids.length === 0) {
    return (
      <>
        {unsaved}
        <div className="empty">
          <p className="empty-title">No assets yet</p>
          <p>Open any asset and select Add to watchlist to follow it here.</p>
          <Link href="/app" className="btn btn-ink">Explore markets</Link>
        </div>
      </>
    );
  }

  return (
    <>
      {unsaved}
      <div className="wl-bar">
        <span className="wl-count">{ids.length} {ids.length === 1 ? "asset" : "assets"}</span>
        {ids.length > 1 && (
          <Link href={`/compare?ids=${encodeURIComponent(ids.slice(0, 6).join(","))}`} className="btn btn-ghost btn-sm">
            Open in compare
          </Link>
        )}
      </div>
      {/* Without share prices there's no gap column. */}
      <div className={premiums.status === "off" ? "wl" : "wl has-gap"}>
        <div className="wl-head" aria-hidden="true">
          <span>Asset</span>
          <span className="wl-type">Type</span>
          <span className="wl-num">Price</span>
          {premiums.status !== "off" && (
            <span className="wl-num wl-gap" title="Token price against the latest US price of the share it tracks, or the price of gold for a gold token">Gap</span>
          )}
          <span className="wl-num wl-24h">24h</span>
          <span className="wl-num wl-7d">7d</span>
          <span className="wl-num wl-spark">7-day trend</span>
          <span />
        </div>
        <ul className="wl-list">
          {ids.map((id) => {
            const entry = byId.get(id) ?? extra[id] ?? "loading";
            if (entry === "loading") {
              return (
                <li key={id} className="wl-row" aria-busy="true">
                  <span className="wl-asset"><span className="skeleton wl-skel" /></span>
                </li>
              );
            }
            if (entry === "missing") {
              return (
                <li key={id} className="wl-row">
                  <span className="wl-missing">
                    <span className="asset-name">{id}</span>
                    <span className="wl-note">Price not available right now</span>
                  </span>
                  <RemoveButton id={id} name={id} />
                </li>
              );
            }
            return <AssetRow key={id} a={entry} premium={premiumById?.get(id)} premiums={premiums} />;
          })}
        </ul>
      </div>
    </>
  );
}
