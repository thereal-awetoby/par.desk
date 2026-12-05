"use client";
import type { Asset } from "@/lib/types";
import { usd, pct } from "@/lib/format";

export default function TickerStrip({ items }: { items: Asset[] }) {
  if (!items.length) return null;
  // One track holding the items twice: the marquee animation moves it left by half its width,
  // so the second copy takes the first one's place and the loop has no seam.
  const copy = (key: "a" | "b") =>
    items.map((a) => {
      const up = (a.change24h ?? 0) >= 0;
      return (
        <span className="ticker-item" key={`${key}-${a.id}`} aria-hidden={key === "b" || undefined}>
          <span className="sym">{a.symbol.toUpperCase()}</span>
          <span className="price">{usd(a.price)}</span>
          <span className="chg" style={{ color: up ? "#6fd598" : "#ff8a70" }}>{pct(a.change24h)}</span>
        </span>
      );
    });
  return (
    <div className="ticker" aria-label="Live market ticker">
      <div className="ticker-track">
        {copy("a")}
        {copy("b")}
      </div>
    </div>
  );
}
