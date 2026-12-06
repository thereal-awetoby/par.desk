"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { PriceSeries } from "@/lib/types";
import { usd } from "@/lib/format";

const RANGES = [
  { label: "1D", days: 1 },
  { label: "7D", days: 7 },
  { label: "30D", days: 30 },
  { label: "90D", days: 90 },
  { label: "1Y", days: 365 },
];

function fmtDate(t: number, days: number): string {
  const d = new Date(t);
  if (days <= 7) return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "2-digit" });
}

export default function DetailChart({ id, height = 360 }: { id: string; height?: number }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(720);
  const [days, setDays] = useState(30);
  const [series, setSeries] = useState<PriceSeries | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => setW(Math.max(280, el.clientWidth));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setFailed(false);
    setHover(null);
    fetch(`/api/price/${encodeURIComponent(id)}?days=${days}`)
      .then(async (r) => {
        // 404: CoinGecko has no history for this asset, which the empty state below covers.
        if (r.status === 404) return null;
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return (await r.json()) as PriceSeries;
      })
      .then((s) => {
        if (!alive) return;
        setSeries(s);
        setLoading(false);
      })
      .catch(() => { if (alive) { setSeries(null); setFailed(true); setLoading(false); } });
    return () => { alive = false; };
  }, [id, days, attempt]);

  const pts = series?.points ?? [];
  const up = pts.length > 1 ? pts[pts.length - 1].v >= pts[0].v : true;
  const color = up ? "var(--up)" : "var(--down)";

  const PAD = { t: 14, r: 58, b: 24, l: 8 };
  const plotW = Math.max(40, w - PAD.l - PAD.r);
  const plotH = height - PAD.t - PAD.b;

  const dom = useMemo(() => {
    if (pts.length === 0) return { tMin: 0, tMax: 1, vMin: 0, vMax: 1 };
    let tMin = Infinity, tMax = -Infinity, vMin = Infinity, vMax = -Infinity;
    for (const p of pts) {
      if (p.t < tMin) tMin = p.t;
      if (p.t > tMax) tMax = p.t;
      if (p.v < vMin) vMin = p.v;
      if (p.v > vMax) vMax = p.v;
    }
    const pad = (vMax - vMin) * 0.1 || Math.abs(vMax) * 0.01 || 1;
    return { tMin, tMax, vMin: vMin - pad, vMax: vMax + pad };
  }, [pts]);

  const x = (t: number) => PAD.l + ((t - dom.tMin) / (dom.tMax - dom.tMin || 1)) * plotW;
  const y = (v: number) => PAD.t + (1 - (v - dom.vMin) / (dom.vMax - dom.vMin || 1)) * plotH;

  const yTicks = useMemo(() => {
    const step = (dom.vMax - dom.vMin) / 4 || 1;
    return [0, 1, 2, 3, 4].map((i) => dom.vMin + step * i);
  }, [dom]);

  const areaPath = pts.length
    ? `M${x(pts[0].t).toFixed(1)},${y(pts[0].v).toFixed(1)} ` +
      pts.slice(1).map((p) => `L${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ") +
      ` L${x(pts[pts.length - 1].t).toFixed(1)},${height - PAD.b} L${x(pts[0].t).toFixed(1)},${height - PAD.b} Z`
    : "";
  const linePathD = pts.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    if (pts.length < 2) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * w;
    const sx = Math.min(plotW, Math.max(0, px - PAD.l));
    const t = dom.tMin + (sx / plotW) * (dom.tMax - dom.tMin);
    let best = 0, bd = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const d = Math.abs(pts[i].t - t);
      if (d < bd) { bd = d; best = i; }
    }
    setHover(best);
  }

  const shown = hover !== null ? pts[hover] : pts[pts.length - 1];

  return (
    <div>
      <div className="chart-head" style={{ marginBottom: 10 }}>
        <div>
          <div className="price" style={{ fontFamily: "var(--serif)", fontSize: 30, fontVariantNumeric: "tabular-nums" }}>
            {shown ? usd(shown.v) : loading ? "…" : "—"}
          </div>
          <div className="small" style={{ marginTop: 2, color: "var(--muted)" }}>
            {hover !== null ? fmtDate(shown.t, days) : series ? `${up ? "+" : "−"}${Math.abs(((pts[pts.length - 1]?.v ?? 0) - (pts[0]?.v ?? 0)) / (pts[0]?.v || 1) * 100).toFixed(2)}% · ${days >= 365 ? "1Y" : days + "D"}` : ""}
          </div>
        </div>
        <div className="range-tabs" style={{ background: "var(--paper)", border: "1px solid var(--line)" }} role="tablist" aria-label="Chart range">
          {RANGES.map((r) => (
            <button key={r.days} type="button" role="tab" aria-selected={r.days === days} className={r.days === days ? "on" : ""}
              style={r.days === days ? { background: "var(--ink)", color: "var(--sheet)" } : {}}
              onClick={() => setDays(r.days)}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div ref={wrapRef} style={{ position: "relative" }} className="detail-chart-wrap">
        {loading ? (
          <div className="skeleton" style={{ height, borderRadius: "var(--radius)" }} aria-label="Loading chart" />
        ) : failed ? (
          <div className="chart-empty chart-failed" style={{ height }}>
            <p>Prices for this range didn’t load.</p>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAttempt((n) => n + 1)}>Try again</button>
          </div>
        ) : pts.length < 2 ? (
          <div className="chart-empty" style={{ height, display: "grid", placeItems: "center", color: "var(--muted)", border: "1px dashed var(--line-strong)", borderRadius: "var(--radius)", background: "var(--sheet)" }}>No chart data for this range.</div>
        ) : (
          <svg className="detail-svg" height={height} viewBox={`0 0 ${w} ${height}`} onPointerMove={onMove} onPointerLeave={() => setHover(null)} style={{ touchAction: "pan-y" }} role="img" aria-label={`${series?.name ?? id} price chart`}>
            <defs>
              <linearGradient id="detail-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity="0.18" />
                <stop offset="100%" stopColor={color} stopOpacity="0" />
              </linearGradient>
            </defs>
            {yTicks.map((v, i) => (
              <g key={i}>
                <line x1={PAD.l} x2={w - PAD.r} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeDasharray="2 5" />
                <text x={w - PAD.r + 8} y={y(v) + 4} fontSize="10.5" fill="var(--muted)" fontFamily="var(--font-mono)">{usd(v, v > 100 ? 0 : 2)}</text>
              </g>
            ))}
            <path key={`area-${days}`} d={areaPath} className="chart-area" fill="url(#detail-area)" />
            <path key={`line-${days}`} d={linePathD} pathLength={1000} className="chart-line" fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            {hover !== null && pts[hover] && (
              <g>
                <line x1={x(pts[hover].t)} x2={x(pts[hover].t)} y1={PAD.t} y2={height - PAD.b} stroke="var(--line-strong)" />
                <circle cx={x(pts[hover].t)} cy={y(pts[hover].v)} r="4.5" fill={color} stroke="var(--sheet)" strokeWidth="2" />
              </g>
            )}
            <text x={PAD.l} y={height - 6} fontSize="10.5" fill="var(--muted)" fontFamily="var(--font-mono)">{fmtDate(dom.tMin, days)}</text>
            <text x={w - PAD.r} y={height - 6} fontSize="10.5" fill="var(--muted)" fontFamily="var(--font-mono)" textAnchor="end">{fmtDate(dom.tMax, days)}</text>
          </svg>
        )}

        {hover !== null && shown && !loading && !failed && pts.length >= 2 && (
          <div className="cg-tip" style={{ left: Math.min(w - 180, Math.max(8, (x(shown.t) ?? 0) + 14)), top: 12, background: "var(--sheet)", border: "1px solid var(--line)", boxShadow: "var(--shadow-md)" }}>
            <div className="head" style={{ color: "var(--ink)" }}>{fmtDate(shown.t, days)}</div>
            <div className="row"><span className="lbl" style={{ color: "var(--muted)" }}>Price</span><span className="val" style={{ color: "var(--ink)" }}>{usd(shown.v)}</span></div>
          </div>
        )}
      </div>
    </div>
  );
}
