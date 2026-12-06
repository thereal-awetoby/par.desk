"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Asset, CompareSeries } from "@/lib/types";
import { usd, pct } from "@/lib/format";
import CompareChart from "./CompareChart";
import AssetPicker from "./AssetPicker";
import AssetAvatar from "./AssetAvatar";
import Sparkline from "./Sparkline";
import Reveal from "./Reveal";

export const DEFAULT_IDS = ["nvidia-xstock", "sp500-xstock", "gold-xstock", "bitcoin", "solana"];

const PRESETS: { label: string; ids: string[] }[] = [
  { label: "Stocks vs crypto", ids: ["nvidia-xstock", "sp500-xstock", "bitcoin", "ethereum"] },
  { label: "Gold & majors", ids: ["gold-xstock", "bitcoin", "ethereum", "solana"] },
  { label: "Tech basket", ids: ["nvidia-xstock", "sp500-xstock", "nasdaq-xstock", "bitcoin", "solana"] },
];

export default function CompareSection({
  initialIds = DEFAULT_IDS,
  showPicker = false,
  defaultDays = 30,
}: {
  initialIds?: string[];
  showPicker?: boolean;
  defaultDays?: number;
}) {
  const [ids, setIds] = useState<string[]>(initialIds);
  const [days, setDays] = useState(defaultDays);
  const [series, setSeries] = useState<CompareSeries[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [allAssets, setAllAssets] = useState<Asset[]>([]);
  const [meta, setMeta] = useState<Map<string, Asset>>(new Map());

  const idsKey = ids.join(",");

  useEffect(() => {
    let alive = true;
    setFailed(false);
    // Nothing picked: the chart asks for a pick, so there is nothing to load.
    if (!idsKey) {
      setSeries([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetch(`/api/compare?ids=${encodeURIComponent(idsKey)}&days=${days}`)
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return (await r.json()) as { series?: CompareSeries[] };
      })
      .then((j) => {
        if (!alive) return;
        setSeries(j.series ?? []);
        setLoading(false);
      })
      .catch(() => { if (alive) { setFailed(true); setLoading(false); } });
    return () => { alive = false; };
  }, [idsKey, days, attempt]);

  // load full asset list once for picker + meta
  useEffect(() => {
    let alive = true;
    const kinds: ("stock" | "etf" | "commodity" | "crypto")[] = ["stock", "etf", "commodity", "crypto"];
    Promise.all(kinds.map((k) => fetch(`/api/assets?kind=${k}`).then((r) => r.json()).catch(() => ({ assets: [] }))))
      .then((results) => {
        if (!alive) return;
        const map = new Map<string, Asset>();
        const all: Asset[] = [];
        for (const r of results) for (const a of (r.assets ?? []) as Asset[]) { map.set(a.id, a); all.push(a); }
        setMeta(map);
        setAllAssets(all);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const toggle = useCallback((id: string) => {
    setIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 6 ? prev : [...prev, id]));
  }, []);

  const summary = useMemo(() => series.map((s) => ({ s, meta: meta.get(s.id) })), [series, meta]);

  return (
    <Reveal>
      <div className="compare-panel">
        {showPicker && (
          <div style={{ padding: "18px 22px 0" }}>
            <div className="toolbar" style={{ marginBottom: 12 }}>
              <span className="eyebrow" style={{ margin: 0 }}>Curate your basket</span>
              <div style={{ marginLeft: "auto", display: "flex", gap: 8, flexWrap: "wrap" }}>
                {PRESETS.map((p) => (
                  <button key={p.label} type="button" className="preset" onClick={() => setIds(p.ids)}>{p.label}</button>
                ))}
              </div>
            </div>
            <AssetPicker assets={allAssets} selected={ids} onToggle={toggle} />
          </div>
        )}

        {loading ? (
          <div className="chart-skel" style={{ height: 340, display: "grid", placeItems: "center" }}>
            <span style={{ color: "#6f6555", fontFamily: "var(--mono)", fontSize: 13, position: "relative", zIndex: 1 }}>Loading live comparison…</span>
          </div>
        ) : failed ? (
          <div className="compare-empty compare-failed">
            <p>The comparison didn’t load.</p>
            <button type="button" className="btn btn-ghost-light btn-sm" onClick={() => setAttempt((n) => n + 1)}>Try again</button>
          </div>
        ) : (
          <CompareChart series={series} days={days} onDaysChange={setDays} />
        )}
      </div>

      {summary.length > 0 && (
        <div className="compare-summary">
          {summary.map(({ s, meta: m }) => {
            const up = s.changePct >= 0;
            return (
              <div className="compare-card" key={s.id}>
                <div className="top">
                  {m && <AssetAvatar src={m.image} name={m.name} symbol={m.symbol} size={26} />}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{s.name}</div>
                    <div className="sym">{s.symbol.toUpperCase()} · {m ? (m.world === "rwa" ? "Solana RWA" : m.platforms[0] ?? "Crypto") : ""}</div>
                  </div>
                </div>
                <div className="price">{usd(s.endPrice)}</div>
                <div className="perf" style={{ color: up ? "#1e7a46" : "#b3402e" }}>
                  {up ? "▲" : "▼"} {pct(s.changePct)} over {days >= 365 ? "1Y" : `${days}D`}
                </div>
                {s.points.length > 1 && (
                  <div style={{ marginTop: 14 }}>
                    <Sparkline values={s.points.map((p) => p.v)} up={s.changePct >= 0} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Reveal>
  );
}
