"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CompareSeries } from "@/lib/types";

const RANGES = [
  { label: "1D", days: 1 },
  { label: "7D", days: 7 },
  { label: "30D", days: 30 },
  { label: "90D", days: 90 },
  { label: "1Y", days: 365 },
];

function fmtIndex(v: number): string {
  return v.toFixed(v >= 1000 ? 0 : 1);
}
function fmtDate(t: number, days: number): string {
  const d = new Date(t);
  if (days <= 7) return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: days > 180 ? "2-digit" : undefined });
}
function niceStep(min: number, max: number, count: number): number {
  const raw = (max - min) / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw || 1)));
  const norm = raw / mag;
  const step = norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10;
  return step * mag;
}

export default function CompareChart({
  series,
  days,
  onDaysChange,
  height = 340,
  showControls = true,
}: {
  series: CompareSeries[];
  days: number;
  onDaysChange?: (d: number) => void;
  height?: number;
  showControls?: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(720);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [hover, setHover] = useState<{ x: number; t: number } | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => setW(Math.max(280, el.clientWidth));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const visible = useMemo(() => series.filter((s) => !hidden.has(s.id)), [series, hidden]);

  // domain
  const dom = useMemo(() => {
    let tMin = Infinity, tMax = -Infinity, vMin = Infinity, vMax = -Infinity;
    for (const s of visible) {
      for (const p of s.points) {
        if (p.t < tMin) tMin = p.t;
        if (p.t > tMax) tMax = p.t;
        if (p.v < vMin) vMin = p.v;
        if (p.v > vMax) vMax = p.v;
      }
    }
    if (!isFinite(tMin)) { tMin = 0; tMax = 1; vMin = 90; vMax = 110; }
    const padV = (vMax - vMin) * 0.12 || 2;
    vMin -= padV; vMax += padV;
    // ensure 100 baseline visible if close
    if (vMin > 100) vMin = 100 - (vMax - 100) * 0.5 - 1;
    if (vMax < 100) vMax = 100 + (100 - vMin) * 0.5 + 1;
    return { tMin, tMax, vMin, vMax };
  }, [visible]);

  const PAD = { t: 14, r: 56, b: 24, l: 10 };
  const plotW = Math.max(40, w - PAD.l - PAD.r);
  const plotH = height - PAD.t - PAD.b;

  const x = (t: number) => PAD.l + ((t - dom.tMin) / (dom.tMax - dom.tMin || 1)) * plotW;
  const y = (v: number) => PAD.t + (1 - (v - dom.vMin) / (dom.vMax - dom.vMin || 1)) * plotH;

  const yTicks = useMemo(() => {
    const step = niceStep(dom.vMin, dom.vMax, 4);
    const ticks: number[] = [];
    const start = Math.ceil(dom.vMin / step) * step;
    // Stop at the top of the range: a tick above it would sit outside the plot and get its label cut off.
    for (let v = start; v <= dom.vMax; v += step) ticks.push(v);
    return ticks.slice(0, 7);
  }, [dom]);

  // nearest value per series at hover time
  const hoverValues = useMemo(() => {
    if (!hover) return null;
    return visible.map((s) => {
      let best = s.points[0];
      let bd = Infinity;
      for (const p of s.points) {
        const d = Math.abs(p.t - hover.t);
        if (d < bd) { bd = d; best = p; }
      }
      return { s, p: best };
    });
  }, [hover, visible]);

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * w;
    const sx = Math.min(plotW, Math.max(0, px - PAD.l));
    const t = dom.tMin + (sx / plotW) * (dom.tMax - dom.tMin);
    setHover({ x: PAD.l + sx, t });
  }

  const toggle = (id: string) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });

  if (visible.length === 0) {
    return (
      <div>
        {showControls && (
          <div className="compare-head">
            <div className="compare-title"><span className="live-dot" /><h3>Performance · indexed to 100</h3></div>
            <RangeTabs days={days} onChange={onDaysChange} />
          </div>
        )}
        <div className="compare-empty">Select at least one asset to compare.</div>
      </div>
    );
  }

  const baselineY = dom.vMin <= 100 && dom.vMax >= 100 ? y(100) : null;

  return (
    <div>
      {showControls && (
        <div className="compare-head">
          <div className="compare-title">
            <span className="live-dot" />
            <h3>Performance · indexed to 100</h3>
            <span>{RANGES.find((r) => r.days === days)?.label}</span>
          </div>
          <RangeTabs days={days} onChange={onDaysChange} />
        </div>
      )}

      <div ref={wrapRef} style={{ position: "relative" }}>
        <svg
          className="compare-svg"
          height={height}
          viewBox={`0 0 ${w} ${height}`}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
          style={{ touchAction: "pan-y" }}
          role="img"
          aria-label="Normalized asset performance chart"
        >
          <defs>
            {visible.map((s, i) => (
              <linearGradient key={s.id} id={`cga-${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity="0.16" />
                <stop offset="100%" stopColor={s.color} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>

          {/* horizontal grid */}
          {yTicks.map((v) => (
            <g key={v}>
              <line x1={PAD.l} x2={w - PAD.r} y1={y(v)} y2={y(v)} stroke="#2b251a" strokeDasharray={v === 100 ? "0" : "2 5"} strokeWidth={v === 100 ? 1.4 : 1} />
              <text x={w - PAD.r + 8} y={y(v) + 4} fontSize="10.5" fill="#6f6555" fontFamily="var(--font-mono)">
                {fmtIndex(v)}
              </text>
            </g>
          ))}

          {/* baseline */}
          {baselineY !== null && (
            <line x1={PAD.l} x2={w - PAD.r} y1={baselineY} y2={baselineY} stroke="#8b8171" strokeDasharray="4 5" strokeWidth="1" opacity="0.7" />
          )}

          {/* areas + lines */}
          {visible.map((s, i) => {
            const pts = s.points;
            if (pts.length < 2) return null;
            const linePath = pts.map((p, pi) => `${pi === 0 ? "M" : "L"}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
            const areaPath = `M${x(pts[0].t).toFixed(1)},${y(pts[0].v).toFixed(1)} ` +
              pts.slice(1).map((p) => `L${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ") +
              ` L${x(pts[pts.length - 1].t).toFixed(1)},${height - PAD.b} L${x(pts[0].t).toFixed(1)},${height - PAD.b} Z`;
            return (
              <g key={s.id}>
                <path key={`area-${s.id}-${days}`} d={areaPath} className="chart-area" fill={`url(#cga-${i})`} />
                <path key={`line-${s.id}-${days}`} d={linePath} pathLength={1000} className="chart-line" fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              </g>
            );
          })}

          {/* crosshair */}
          {hover && hoverValues && (
            <g>
              <line x1={hover.x} x2={hover.x} y1={PAD.t} y2={height - PAD.b} stroke="#8b8171" strokeWidth="1" strokeDasharray="3 4" />
              {hoverValues.map(({ s, p }) => (
                <circle key={s.id} cx={x(p.t)} cy={y(p.v)} r="4" fill={s.color} stroke="#0f0c08" strokeWidth="2" />
              ))}
            </g>
          )}

          {/* x labels */}
          <text x={PAD.l} y={height - 6} fontSize="10.5" fill="#6f6555" fontFamily="var(--font-mono)">{fmtDate(dom.tMin, days)}</text>
          <text x={w - PAD.r} y={height - 6} fontSize="10.5" fill="#6f6555" fontFamily="var(--font-mono)" textAnchor="end">{fmtDate(dom.tMax, days)}</text>
        </svg>

        {/* tooltip */}
        {hover && hoverValues && (
          <div
            className="cg-tip"
            style={{
              left: Math.min(w - 180, Math.max(8, hover.x + 14)),
              top: 12,
            }}
          >
            <div className="head">{fmtDate(hover.t, days)}</div>
            {hoverValues.map(({ s, p }) => (
              <div className="row" key={s.id}>
                <span className="lbl" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <span className="dot" style={{ width: 8, height: 8, borderRadius: 4, background: s.color, display: "inline-block" }} />
                  {s.symbol.toUpperCase()}
                </span>
                <span className="val" style={{ color: p.v >= 100 ? "#6fd598" : "#ff8a70" }}>
                  {fmtIndex(p.v)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* legend */}
      <div className="compare-legend">
        {series.map((s) => {
          const isHidden = hidden.has(s.id);
          const up = s.changePct >= 0;
          return (
            <button
              key={s.id}
              type="button"
              className={`legend-item ${isHidden ? "off" : ""}`}
              onClick={() => toggle(s.id)}
              title={isHidden ? "Show" : "Hide"}
              style={{ background: "none", border: 0, padding: 0, font: "inherit", cursor: "pointer" }}
            >
              <span className="dot" style={{ background: s.color }} />
              <span className="sym">{s.symbol.toUpperCase()}</span>
              <span className="chg" style={{ color: up ? "#6fd598" : "#ff8a70" }}>
                {up ? "▲" : "▼"} {Math.abs(s.changePct).toFixed(1)}%
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function RangeTabs({ days, onChange }: { days: number; onChange?: (d: number) => void }) {
  if (!onChange) return null;
  return (
    <div className="range-tabs" role="tablist" aria-label="Chart range">
      {RANGES.map((r) => (
        <button key={r.days} type="button" role="tab" aria-selected={r.days === days} className={r.days === days ? "on" : ""} onClick={() => onChange(r.days)}>
          {r.label}
        </button>
      ))}
    </div>
  );
}
