"use client";
import { useEffect, useState } from "react";
import { compact } from "@/lib/format";

const DURATION = 1100;

export default function CountUp({
  value,
  format = "compact",
  className,
}: {
  value: number;
  format?: "compact" | "int";
  className?: string;
}) {
  const [text, setText] = useState("0");

  useEffect(() => {
    const fmt = (v: number) => (format === "int" ? Math.round(v).toLocaleString("en-US") : compact(v));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setText(fmt(value));
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION);
      const eased = 1 - Math.pow(1 - t, 3);
      setText(fmt(value * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, format]);

  return <span className={className}>{text}</span>;
}
