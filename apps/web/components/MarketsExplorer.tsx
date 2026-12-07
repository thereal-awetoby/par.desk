"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Asset, AssetKind, PremiumRow } from "@/lib/types";
import { usd, compact } from "@/lib/format";
import { toggleWatch, useWatchlist } from "@/lib/watchlist";
import { gapTitle, usePremiums, type Premiums } from "@/lib/premiums";
import { fmtGap, gapFilterOf, REGIME_LABEL, TIGHT_PCT, WIDE_PCT, type GapFilter } from "@/lib/regime";
import { nyClock, nyDayName } from "@/lib/market-hours";
import type { MarketSession } from "@/lib/types";
import Sparkline from "./Sparkline";
import AssetAvatar from "./AssetAvatar";
import GapDot from "./GapDot";

type SortKey = "name" | "price" | "premium" | "change24h" | "change7d" | "change30d" | "marketCap" | "volume";

/** "rwa" is every tokenized asset; "all" adds crypto. */
type Tab = AssetKind | "all" | "rwa";

const PAGE_SIZE = 50;

const KINDS: { key: Tab; label: string }[] = [
  { key: "rwa", label: "Tokenized" },
  { key: "stock", label: "Stocks" },
  { key: "etf", label: "ETFs" },
  { key: "commodity", label: "Commodities" },
  { key: "crypto", label: "Crypto" },
  { key: "all", label: "All" },
];

const KIND_BADGE: Record<AssetKind, string> = { stock: "Stock", etf: "ETF", commodity: "Cmdty", crypto: "Crypto" };

function Delta({ v, suffix = "" }: { v: number | null | undefined; suffix?: string }) {
  if (v == null) return <span className="delta flat">—</span>;
  const up = v >= 0;
  return <span className={`delta ${up ? "up" : "down"}`} style={up ? { color: "#1e7a46" } : { color: "#b3402e" }}>{up ? "▲" : "▼"} {Math.abs(v).toFixed(2)}%{suffix}</span>;
}

/** A token's premium or discount to its share, with its label as a dot. Crypto rows have no
 *  share, so the cell stays empty. */
function Premium({ a, row, state }: { a: Asset; row: PremiumRow | undefined; state: Premiums }) {
  if (a.world !== "rwa") return null;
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

const GAP_FILTERS: { key: GapFilter | "all"; label: string }[] = [
  { key: "all", label: "Any gap" },
  { key: "tight", label: "Tight" },
  { key: "premium", label: "Premium" },
  { key: "discount", label: "Discount" },
  { key: "dislocated", label: "Dislocated" },
];

/** One line on where the US market is, since every gap is read against it. Gold tokens are read against
 *  gold instead, which has its own hours. */
function SessionNote({ session, gold }: { session: MarketSession; gold: boolean }) {
  const now = Date.now();
  const goldNote = gold ? " Gold tokens are compared with the gold price, which is shut from Friday 5:00 PM to Sunday 6:00 PM ET." : "";
  if (session.open && session.closesAt) {
    return <p className="gap-session">US market open until {nyClock(session.closesAt)}. Gaps compare each token with the live share price.{goldNote}</p>;
  }
  return (
    <p className="gap-session">
      US market closed until {nyDayName(session.nextOpen, now)} {nyClock(session.nextOpen)}. Gaps compare each token with{" "}
      {nyDayName(session.lastClose, now) === "today" ? "today’s" : `${nyDayName(session.lastClose, now)}’s`} close.{goldNote}
    </p>
  );
}

function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" />
    </svg>
  );
}

function sortVal(a: Asset, k: SortKey): number | string {
  switch (k) {
    case "name": return a.name.toLowerCase();
    case "price": return a.price ?? 0;
    case "premium": return 0; // sorted separately, see `filtered`
    case "change24h": return a.change24h ?? -Infinity;
    case "change7d": return a.change7d ?? -Infinity;
    case "change30d": return a.change30d ?? -Infinity;
    case "marketCap": return a.marketCap ?? 0;
    case "volume": return a.volume ?? 0;
  }
}

/** Page numbers to show: the first, the last, and the pages around the current one, with gaps as null. */
function pageList(current: number, pages: number): (number | null)[] {
  const keep = new Set([1, pages, current - 1, current, current + 1]);
  const out: (number | null)[] = [];
  for (let p = 1; p <= pages; p++) {
    if (keep.has(p)) out.push(p);
    else if (out[out.length - 1] !== null) out.push(null);
  }
  return out;
}

export default function MarketsExplorer({
  assets,
  initialKind = "rwa",
  initialQuery = "",
  focusSearch = false,
}: {
  assets: Asset[];
  /** Tab to open on, from /app?kind=… */
  initialKind?: Tab;
  /** Search text to start with, from the header search bar (/app?q=…). */
  initialQuery?: string;
  /** Focus the search box, from the header search bar with nothing typed (/app?focus=search). */
  focusSearch?: boolean;
}) {
  const [kind, setKind] = useState<Tab>(initialKind);
  const [q, setQ] = useState(initialQuery);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "marketCap", dir: -1 });
  const [page, setPage] = useState(1);
  const [gap, setGap] = useState<GapFilter | "all">("all");
  const searchRef = useRef<HTMLInputElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const watched = useWatchlist();
  const watchedSet = useMemo(() => new Set(watched ?? []), [watched]);
  const premiums = usePremiums();
  const premiumById = premiums.status === "ready" ? premiums.byId : null;

  useEffect(() => {
    if (focusSearch) searchRef.current?.focus();
  }, [focusSearch]);

  // A new search from the header while already on this page. It searches everything.
  useEffect(() => {
    setQ(initialQuery);
    if (initialQuery) setKind("all");
  }, [initialQuery]);

  // A new filter or sort starts again from the first page.
  useEffect(() => {
    setPage(1);
  }, [kind, q, sort, gap]);

  // Crypto has no gaps to filter by.
  const gapOn = kind !== "crypto" && premiumById !== null;
  const gapNow = gapOn ? gap : "all";

  // Assets of the tab that match the search, before the gap filter.
  const matched = useMemo(() => {
    const query = q.trim().toLowerCase();
    let list = assets;
    if (kind === "rwa") list = list.filter((a) => a.world === "rwa");
    else if (kind !== "all") list = list.filter((a) => a.kind === kind);
    if (query) list = list.filter((a) => a.name.toLowerCase().includes(query) || a.symbol.toLowerCase().includes(query) || a.id.includes(query));
    return list;
  }, [assets, kind, q]);

  const gapCounts = useMemo(() => {
    const c: Record<GapFilter | "all", number> = { all: 0, tight: 0, premium: 0, discount: 0, dislocated: 0 };
    if (!premiumById) return c;
    for (const a of matched) {
      const row = premiumById.get(a.id);
      if (!row) continue;
      c.all += 1;
      c[gapFilterOf(row.regime)] += 1;
    }
    return c;
  }, [matched, premiumById]);

  function chooseGap(g: GapFilter | "all") {
    setGap(g);
    // The premium and discount filters read best with the widest gap first.
    if (g === "premium") setSort({ key: "premium", dir: -1 });
    if (g === "discount") setSort({ key: "premium", dir: 1 });
  }

  const filtered = useMemo(() => {
    let list = matched;
    if (gapNow !== "all" && premiumById) {
      list = list.filter((a) => {
        const row = premiumById.get(a.id);
        return row != null && gapFilterOf(row.regime) === gapNow;
      });
    }
    return [...list].sort((a, b) => {
      if (sort.key === "premium") {
        // Rows without a premium go last in either direction.
        const pa = premiumById?.get(a.id)?.premiumPct, pb = premiumById?.get(b.id)?.premiumPct;
        if (pa == null || pb == null) return (pa == null ? 1 : 0) - (pb == null ? 1 : 0);
        return (pa - pb) * sort.dir;
      }
      const va = sortVal(a, sort.key), vb = sortVal(b, sort.key);
      if (typeof va === "string" && typeof vb === "string") return va.localeCompare(vb) * sort.dir;
      return ((va as number) - (vb as number)) * sort.dir;
    });
  }, [matched, sort, premiumById, gapNow]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: assets.length, rwa: 0 };
    for (const a of assets) {
      c[a.kind] = (c[a.kind] ?? 0) + 1;
      if (a.world === "rwa") c.rwa += 1;
    }
    return c;
  }, [assets]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const from = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(from, from + PAGE_SIZE);
  // Only tokenized rows have a premium, so a page of crypto alone leaves the column out.
  const showPremium = premiums.status !== "off" && rows.some((a) => a.world === "rwa");

  function goTo(p: number) {
    setPage(p);
    const el = topRef.current;
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 96, behavior: "smooth" });
  }

  function toggleSort(key: SortKey) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: key === "name" ? 1 : -1 }));
  }
  const arrow = (key: SortKey) => (sort.key === key ? (sort.dir === 1 ? " ↑" : " ↓") : "");

  const th = (key: SortKey | null, label: string, cls = "", title?: string) => (
    <th className={cls} title={title} aria-sort={key && sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : undefined}>
      {key ? (
        <button type="button" onClick={() => toggleSort(key)} style={{ background: "none", border: 0, padding: 0, font: "inherit", color: "inherit", cursor: "pointer" }}>
          {label}{arrow(key)}
        </button>
      ) : label}
    </th>
  );

  return (
    <div ref={topRef}>
      <div className="toolbar">
        <div className="seg" role="tablist" aria-label="Asset type">
          {KINDS.map((k) => (
            <button key={k.key} role="tab" aria-selected={kind === k.key} className={kind === k.key ? "on" : ""} onClick={() => setKind(k.key)}>
              {k.label} <span style={{ opacity: 0.6, fontSize: 11 }}>{counts[k.key] ?? 0}</span>
            </button>
          ))}
        </div>
        <div className="toolbar-search">
          <div className="search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
            <input ref={searchRef} placeholder="Search assets…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search assets" />
          </div>
        </div>
      </div>

      {gapOn && gapCounts.all > 0 && premiums.status === "ready" && (
        <div className="gap-bar">
          <div className="chips" role="group" aria-label="Filter by gap to the share or gold price">
            {GAP_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                className={gapNow === f.key ? "chip on" : "chip"}
                aria-pressed={gapNow === f.key}
                disabled={gapCounts[f.key] === 0 && gapNow !== f.key}
                onClick={() => chooseGap(f.key)}
              >
                {f.label}
                <span className="count">{gapCounts[f.key]}</span>
              </button>
            ))}
          </div>
          <SessionNote session={premiums.session} gold={premiums.rows.some((r) => r.basis === "spot")} />
        </div>
      )}

      {filtered.length === 0 ? (
        gapNow !== "all" ? (
          <div className="empty">
            <h3>No tokens with this gap right now</h3>
            <p>Gaps move with the market. Try another filter.</p>
            <button type="button" className="btn btn-ink" onClick={() => chooseGap("all")}>Show every gap</button>
          </div>
        ) : (
          <div className="empty">
            <h3>No assets match</h3>
            <p>Try a different search or asset type.</p>
          </div>
        )
      ) : (
        <div className="card" style={{ overflow: "hidden", padding: 0 }}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th className="star-col"><span className="sr-only">Watchlist</span></th>
                  {th("name", "Asset")}
                  <th className="hide-mobile">Type</th>
                  {th("price", "Price", "num")}
                  {showPremium && th("premium", "Premium", "num hide-mobile", "Token price against the latest US price of the share it tracks, or the price of gold for a gold token")}
                  {th("change24h", "24h", "num hide-mobile")}
                  {th("change7d", "7d", "num hide-mobile")}
                  {th("change30d", "30d", "num hide-mobile")}
                  {th("marketCap", "Market cap", "num hide-mobile")}
                  {th("volume", "24h volume", "num hide-mobile")}
                  <th className="num hide-mobile">Last 7d</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => {
                  const on = watchedSet.has(a.id);
                  return (
                    <tr key={`${a.kind}-${a.id}`}>
                      <td className="star-col">
                        <button
                          type="button"
                          className={on ? "star-btn on" : "star-btn"}
                          aria-pressed={on}
                          aria-label={on ? `Remove ${a.name} from watchlist` : `Add ${a.name} to watchlist`}
                          onClick={() => toggleWatch(a.id)}
                        >
                          <StarIcon />
                        </button>
                      </td>
                      <td>
                        <div className="asset-cell">
                          <Link href={`/asset/${encodeURIComponent(a.id)}`} style={{ display: "flex", alignItems: "center", gap: 12, color: "inherit", textDecoration: "none" }}>
                            <AssetAvatar src={a.image} name={a.name} symbol={a.symbol} />
                            <div>
                              <div className="name">{a.name}</div>
                              <div className="asset-tick">{a.symbol.toUpperCase()} · {a.world === "rwa" ? "Solana" : (a.platforms[0] ?? "Crypto")}</div>
                            </div>
                          </Link>
                        </div>
                      </td>
                      <td className="hide-mobile"><span className={`badge${a.world === "rwa" ? " ink" : ""}`}>{KIND_BADGE[a.kind]}</span></td>
                      <td className="num">
                        {usd(a.price)}
                        {/* On phones the other columns are hidden, so the line under the price shows the
                            gap while gaps are being filtered or sorted, and the 24h change otherwise. */}
                        <div className="show-mobile" style={{ marginTop: 2 }}>
                          {(gapNow !== "all" || sort.key === "premium") && a.world === "rwa" ? (
                            <Premium a={a} row={premiumById?.get(a.id)} state={premiums} />
                          ) : (
                            <Delta v={a.change24h} />
                          )}
                        </div>
                      </td>
                      {showPremium && (
                        <td className="num hide-mobile"><Premium a={a} row={premiumById?.get(a.id)} state={premiums} /></td>
                      )}
                      <td className="num hide-mobile"><Delta v={a.change24h} /></td>
                      <td className="num hide-mobile"><Delta v={a.change7d} /></td>
                      <td className="num hide-mobile"><Delta v={a.change30d} /></td>
                      <td className="num hide-mobile">{compact(a.marketCap)}</td>
                      <td className="num hide-mobile">{compact(a.volume)}</td>
                      <td className="num hide-mobile">
                        <Sparkline values={a.spark} width={100} height={30} up={(a.change7d ?? 0) >= 0} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="table-foot">
            <span>Showing {from + 1}–{from + rows.length} of {filtered.length}</span>
            {pages > 1 && (
              <nav className="pager" aria-label="Pages">
                <button type="button" className="pager-step" onClick={() => goTo(current - 1)} disabled={current === 1} aria-label="Previous page">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg>
                </button>
                {pageList(current, pages).map((p, i) =>
                  p === null ? (
                    <span key={`gap-${i}`} className="pager-gap">…</span>
                  ) : (
                    <button key={p} type="button" className={p === current ? "on" : ""} aria-current={p === current ? "page" : undefined} onClick={() => goTo(p)}>
                      {p}
                    </button>
                  ),
                )}
                <button type="button" className="pager-step" onClick={() => goTo(current + 1)} disabled={current === pages} aria-label="Next page">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
                </button>
              </nav>
            )}
            <span className="table-note">
              Prices in USD.
              {showPremium && premiums.status === "ready" && (
                <span className="hide-mobile"> Premium compares each of the {premiums.limit} largest tokens with its US share price, or with the price of gold.</span>
              )}
            </span>
          </div>
          {showPremium && premiums.status === "ready" && (
            <div className="gap-legend" aria-label="What the dots mean">
              <span><GapDot regime="tight" /> Tight, under {TIGHT_PCT}%</span>
              <span><GapDot regime="mild-premium" /> Mild, {TIGHT_PCT}% to {WIDE_PCT}%</span>
              <span><GapDot regime="wide-premium" /> Wide, {WIDE_PCT}% or more</span>
              <span><GapDot regime="dislocated" /> Dislocated: the market is closed or the token barely trades</span>
              <Link href="/research#gap-labels">How gaps are labeled</Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
