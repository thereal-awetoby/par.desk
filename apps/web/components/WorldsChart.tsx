"use client";
import { useRef, useState, type PointerEvent } from "react";
import { pct } from "@/lib/format";

const W = 600;
const WEEK = 7 * 24 * 60 * 60 * 1000;

/** Change since the start of the week, from a value indexed to 100. */
const change = (v: number) => pct(v - 100);

/**
 * Tokenized assets and crypto over the last 7 days, each as its combined market cap
 * indexed to 100. Hover or drag to read a point.
 */
export default function WorldsChart({ tokenized, crypto, height = 120 }: { tokenized: number[]; crypto: number[]; height?: number }) {
  const n = Math.min(tokenized.length, crypto.length);
  const [at, setAt] = useState<number | null>(null);
  const plotRef = useRef<HTMLDivElement>(null);

  if (n < 2) return <p className="wc-empty">Not enough price history for the last 7 days.</p>;

  const values = [...tokenized.slice(0, n), ...crypto.slice(0, n), 100];
  const pad = (Math.max(...values) - Math.min(...values)) * 0.14 || 1;
  const lo = Math.min(...values) - pad;
  const hi = Math.max(...values) + pad;
  const x = (i: number) => (i / (n - 1)) * W;
  const y = (v: number) => height - ((v - lo) / (hi - lo)) * height;
  const line = (s: number[]) => s.slice(0, n).map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");

  function onMove(e: PointerEvent<HTMLDivElement>) {
    const r = plotRef.current?.getBoundingClientRect();
    if (!r || r.width === 0) return;
    const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    setAt(Math.round(f * (n - 1)));
  }

  const last = n - 1;
  const left = at == null ? 0 : (at / last) * 100;
  const when = at == null
    ? ""
    : new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
        .format(new Date(Date.now() - ((last - at) / last) * WEEK));

  return (
    <div className="wc">
      <div ref={plotRef} className="wc-plot" style={{ height }} onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setAt(null)}>
        <svg viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" aria-hidden="true">
          <line x1="0" x2={W} y1={y(100)} y2={y(100)} className="wc-base" vectorEffect="non-scaling-stroke" />
          <path d={line(crypto)} className="wc-line crypto" vectorEffect="non-scaling-stroke" />
          <path d={line(tokenized)} className="wc-line rwa" vectorEffect="non-scaling-stroke" />
          {at != null && <line x1={x(at)} x2={x(at)} y1="0" y2={height} className="wc-cross" vectorEffect="non-scaling-stroke" />}
        </svg>
        {at != null && (
          <>
            <span className="wc-dot rwa" style={{ left: `${left}%`, top: y(tokenized[at]) }} />
            <span className="wc-dot crypto" style={{ left: `${left}%`, top: y(crypto[at]) }} />
            <div className="wc-tip" data-side={at > last / 2 ? "left" : "right"} style={{ left: `${left}%` }}>
              <div className="wc-tip-time">{when}</div>
              <div><i className="wc-key rwa" />Tokenized<b>{change(tokenized[at])}</b></div>
              <div><i className="wc-key crypto" />Crypto<b>{change(crypto[at])}</b></div>
            </div>
          </>
        )}
      </div>
      <div className="wc-legend">
        <span><i className="wc-key rwa" />Tokenized <b className={tokenized[last] >= 100 ? "up" : "down"}>{change(tokenized[last])}</b></span>
        <span><i className="wc-key crypto" />Crypto <b className={crypto[last] >= 100 ? "up" : "down"}>{change(crypto[last])}</b></span>
        <span className="wc-span">7 days, by market cap</span>
      </div>
    </div>
  );
}
