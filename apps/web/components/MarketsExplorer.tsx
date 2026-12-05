"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Asset, AssetKind } from "@/lib/types";
import { usd, pct, compact, num } from "@/lib/format";
import Sparkline from "./Sparkline";
import AssetAvatar from "./AssetAvatar";

type SortKey = "name" | "price" | "change24h" | "change7d" | "change30d" | "marketCap" | "volume";

const KINDS: { key: AssetKind | "all"; label: string }[] = [
  { key: "all", label: "Everything" },
  { key: "stock", label: "Stocks" },
  { key: "etf", label: "ETFs" },
  { key: "commodity", label: "Commodities" },
  { key: "crypto", label: "Crypto" },
];

const KIND_BADGE: Record<AssetKind, string> = { stock: "Stock", etf: "ETF", commodity: "Cmdty", crypto: "Crypto" };

function Delta({ v, suffix = "" }: { v: number | null | undefined; suffix?: string }) {
  if (v == null) return <span className="delta flat">—</span>;
  const up = v >= 0;
  return <span className={`delta ${up ? "up" : "down"}`} style={up ? { color: "#1e7a46" } : { color: "#b3402e" }}>{up ? "▲" : "▼"} {pct(v)}{suffix}</span>;
}

function sortVal(a: Asset, k: SortKey): number | string {
  switch (k) {
    case "name": return a.name.toLowerCase();
    case "price": return a.price ?? 0;
    case "change24h": return a.change24h ?? -Infinity;
    case "change7d": return a.change7d ?? -Infinity;
    case "change30d": return a.change30d ?? -Infinity;
    case "marketCap": return a.marketCap ?? 0;
    case "volume": return a.volume ?? 0;
  }
}

export default function MarketsExplorer({
  assets,
  initialKind = "all",
  initialQuery = "",
  focusSearch = false,
}: {
  assets: Asset[];
  /** Tab to open on, from /markets?kind=… */
  initialKind?: AssetKind | "all";
  /** Search text to start with, from the header search bar (/markets?q=…). */
  initialQuery?: string;
  /** Focus the search box, from the header search bar with nothing typed (/markets?focus=search). */
  focusSearch?: boolean;
}) {
  const [kind, setKind] = useState<AssetKind | "all">(initialKind);
  const [q, setQ] = useState(initialQuery);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "marketCap", dir: -1 });
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusSearch) searchRef.current?.focus();
  }, [focusSearch]);

  // A new search from the header while already on this page.
  useEffect(() => {
    setQ(initialQuery);
  }, [initialQuery]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    let list = assets;
    if (kind !== "all") list = list.filter((a) => a.kind === kind);
    if (query) list = list.filter((a) => a.name.toLowerCase().includes(query) || a.symbol.toLowerCase().includes(query) || a.id.includes(query));
    const sorted = [...list].sort((a, b) => {
      const va = sortVal(a, sort.key), vb = sortVal(b, sort.key);
      if (typeof va === "string" && typeof vb === "string") return va.localeCompare(vb) * sort.dir;
      return ((va as number) - (vb as number)) * sort.dir;
    });
    return sorted.slice(0, 200);
  }, [assets, kind, q, sort]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: assets.length };
    for (const a of assets) c[a.kind] = (c[a.kind] ?? 0) + 1;
    return c;
  }, [assets]);

  function toggleSort(key: SortKey) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: key === "name" ? 1 : -1 }));
  }
  const arrow = (key: SortKey) => (sort.key === key ? (sort.dir === 1 ? " ↑" : " ↓") : "");

  const th = (key: SortKey | null, label: string, cls = "") => (
    <th className={cls}>
      {key ? (
        <button type="button" onClick={() => toggleSort(key)} style={{ background: "none", border: 0, padding: 0, font: "inherit", color: "inherit", cursor: "pointer" }}>
          {label}{arrow(key)}
        </button>
      ) : label}
    </th>
  );

  return (
    <div>
      <div className="toolbar">
        <div className="seg" role="tablist" aria-label="Asset type">
          {KINDS.map((k) => (
            <button key={k.key} role="tab" aria-selected={kind === k.key} className={kind === k.key ? "on" : ""} onClick={() => setKind(k.key)}>
              {k.label} <span style={{ opacity: 0.6, fontSize: 11 }}>{counts[k.key] ?? 0}</span>
            </button>
          ))}
        </div>
        <div style={{ marginLeft: "auto" }}>
          <div className="search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
            <input ref={searchRef} placeholder="Search assets…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search assets" />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty">
          <h3>No assets match</h3>
          <p>Try a different search or asset type.</p>
        </div>
      ) : (
        <div className="card" style={{ overflow: "hidden", padding: 0 }}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  {th("name", "Asset")}
                  <th className="hide-mobile">Type</th>
                  {th("price", "Price", "num")}
                  {th("change24h", "24h", "num hide-mobile")}
                  {th("change7d", "7d", "num hide-mobile")}
                  {th("change30d", "30d", "num hide-mobile")}
                  {th("marketCap", "Market cap", "num hide-mobile")}
                  <th className="num hide-mobile">Last 7d</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={`${a.kind}-${a.id}`}>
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
                    <td className="hide-mobile"><span className={`badge ${a.world === "rwa" ? "ink" : "lime"}`}>{KIND_BADGE[a.kind]}</span></td>
                    <td className="num">
                      {usd(a.price)}
                      {/* on phones the 24h column is hidden and the change sits under the price */}
                      <div className="show-mobile" style={{ marginTop: 2 }}><Delta v={a.change24h} /></div>
                    </td>
                    <td className="num hide-mobile"><Delta v={a.change24h} /></td>
                    <td className="num hide-mobile"><Delta v={a.change7d} /></td>
                    <td className="num hide-mobile"><Delta v={a.change30d} /></td>
                    <td className="num hide-mobile">{compact(a.marketCap)}</td>
                    <td className="num hide-mobile">
                      <Sparkline values={a.spark} width={110} height={30} up={(a.change7d ?? 0) >= 0} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ padding: "10px 18px", borderTop: "1px solid var(--line)", fontSize: 12, color: "var(--muted)", display: "flex", justifyContent: "space-between" }}>
            <span>{filtered.length} assets shown</span>
            <span>Prices in USD · sparklines: 7-day trend · {num(filtered.length)} rows</span>
          </div>
        </div>
      )}
    </div>
  );
}
