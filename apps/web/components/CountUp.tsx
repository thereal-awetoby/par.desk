"use client";
import { useId, useLayoutEffect, useState } from "react";
import { compact } from "@/lib/format";
import InlineScript, { js } from "./InlineScript";

const DURATION = 1100;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function fmt(v: number, format: "compact" | "int"): string {
  return format === "int" ? Math.round(v).toLocaleString("en-US") : compact(v);
}

/**
 * Counts up to `value`. The server sends the final number, so it is in the HTML and holds its
 * width from the first paint. With JavaScript on, an inline script hides it until hydration and
 * the count starts from 0 then; with reduced motion the final number stays as it is.
 */
export default function CountUp({
  value,
  format = "compact",
  className,
}: {
  value: number;
  format?: "compact" | "int";
  className?: string;
}) {
  const domId = useId();
  const [text, setText] = useState(() => fmt(value, format));

  // Layout effect, so the first frame after hydration (or after a client-side navigation)
  // already shows 0 instead of the final number for a moment.
  useLayoutEffect(() => {
    const el = document.getElementById(domId);
    if (window.matchMedia(REDUCED_MOTION).matches) {
      setText(fmt(value, format));
      if (el) el.style.visibility = "";
      return;
    }
    setText(fmt(0, format));
    if (el) el.style.visibility = "";
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      // rAF can report a frame time slightly before `start`, so clamp at 0 as well.
      const t = Math.min(1, Math.max(0, (now - start) / DURATION));
      const eased = 1 - Math.pow(1 - t, 3);
      setText(fmt(value * eased, format));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [domId, value, format]);

  return (
    <>
      <span id={domId} className={className} suppressHydrationWarning>{text}</span>
      <InlineScript
        html={`(function(){try{if(matchMedia(${js(REDUCED_MOTION)}).matches)return;var e=document.getElementById(${js(domId)});if(e)e.style.visibility="hidden"}catch(x){}})()`}
      />
    </>
  );
}
