import type { CSSProperties } from "react";

/** A shimmering placeholder block. `dark` is for the dark hero and chart panels. */
export function Bar({ w = "100%", h = 14, r = 8, dark = false, style }: { w?: number | string; h?: number; r?: number; dark?: boolean; style?: CSSProperties }) {
  return <span className={dark ? "chart-skel" : "skeleton"} style={{ display: "block", width: w, height: h, borderRadius: r, ...style }} />;
}

/** Placeholder for the eyebrow, title and intro line at the top of a page. */
export function HeadSkeleton() {
  return (
    <div>
      <Bar w={120} h={11} />
      <Bar w="min(520px, 80%)" h={46} r={10} style={{ marginTop: 22 }} />
      <Bar w="min(420px, 70%)" h={16} style={{ marginTop: 18 }} />
    </div>
  );
}
