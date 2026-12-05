"use client";
import { useMemo, useState } from "react";
import type { Asset } from "@/lib/types";
import { usd, pct } from "@/lib/format";
import AssetAvatar from "./AssetAvatar";

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}
function XIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" style={{ width: 12, height: 12 }}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

const KIND_BADGE: Record<string, string> = { stock: "Stock", etf: "ETF", commodity: "Cmdty", crypto: "Crypto" };

export default function AssetPicker({
  assets,
  selected,
  onToggle,
  max = 6,
}: {
  assets: Asset[];
  selected: string[];
  onToggle: (id: string) => void;
  max?: number;
}) {
  const [q, setQ] = useState("");
  const byId = useMemo(() => new Map(assets.map((a) => [a.id, a])), [assets]);

  const results = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return [];
    const out: Asset[] = [];
    for (const a of assets) {
      if (out.length >= 8) break;
      if (selected.includes(a.id)) continue;
      if (a.name.toLowerCase().includes(query) || a.symbol.toLowerCase().includes(query) || a.id.includes(query)) out.push(a);
    }
    return out;
  }, [q, assets, selected]);

  const chosen = selected.map((id) => byId.get(id)).filter((a): a is Asset => !!a);

  return (
    <div className="picker">
      <div className="search" style={{ maxWidth: "none" }}>
        <SearchIcon />
        <input
          placeholder="Search stocks, ETFs, commodities, crypto…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search assets"
        />
      </div>

      {results.length > 0 && (
        <div style={{ marginTop: 8, border: "1px solid var(--line)", borderRadius: 10, overflow: "hidden" }}>
          {results.map((a) => {
            const full = selected.length >= max;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => { onToggle(a.id); setQ(""); }}
                disabled={full}
                style={{
                  display: "flex", alignItems: "center", gap: 12, width: "100%", textAlign: "left",
                  padding: "10px 14px", background: "var(--sheet)", border: 0, borderBottom: "1px solid var(--line)",
                  opacity: full ? 0.5 : 1, cursor: full ? "not-allowed" : "pointer", font: "inherit",
                }}
              >
                <AssetAvatar src={a.image} name={a.name} symbol={a.symbol} size={28} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{a.name}</span>
                  <span className="asset-tick" style={{ display: "block" }}>{a.symbol.toUpperCase()} · {a.world === "rwa" ? "Solana" : (a.platforms[0] ?? "Crypto")}</span>
                </span>
                <span className="badge muted" style={{ marginRight: 8 }}>{KIND_BADGE[a.kind] ?? a.kind}</span>
                <span className="mono" style={{ fontSize: 13 }}>{usd(a.price)}</span>
              </button>
            );
          })}
        </div>
      )}

      {chosen.length > 0 && (
        <div className="picker-row">
          {chosen.map((a) => (
            <span key={a.id} className="chip on" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 7, height: 7, borderRadius: 4, background: "var(--accent)" }} />
              {a.symbol.toUpperCase()}
              <button type="button" onClick={() => onToggle(a.id)} aria-label={`Remove ${a.name}`} style={{ background: "none", border: 0, color: "inherit", padding: 0, display: "grid", placeItems: "center" }}>
                <XIcon />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
