"use client";
import type { Asset } from "@/lib/types";
import { usd, pct } from "@/lib/format";

export default function TickerStrip({ items }: { items: Asset[] }) {
  if (!items.length) return null;
  const row = (key: string) => (
    <div className="ticker-track" key={key} aria-hidden={key === "b"}>
      {items.map((a) => {
        const up = (a.change24h ?? 0) >= 0;
        return (
          <span className="ticker-item" key={a.id}>
            <span className="sym">{a.symbol.toUpperCase()}</span>
            <span className="price">{usd(a.price)}</span>
            <span className="chg" style={{ color: up ? "#6fd598" : "#ff8a70" }}>{pct(a.change24h)}</span>
          </span>
        );
      })}
    </div>
  );
  return (
    <div className="ticker" aria-label="Live market ticker">
      {row("a")}
      {row("b")}
    </div>
  );
}
