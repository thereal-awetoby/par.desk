import type { CSSProperties, ReactNode } from "react";

/** A shimmering placeholder block. `dark` is for the dark hero and chart panels. */
export function Bar({ w = "100%", h = 14, r = 8, dark = false, style }: { w?: number | string; h?: number; r?: number; dark?: boolean; style?: CSSProperties }) {
  return <span className={dark ? "chart-skel" : "skeleton"} style={{ display: "block", width: w, height: h, borderRadius: r, ...style }} />;
}

/** The sculpture band at the top of a page, with placeholders for the eyebrow, title and intro line. */
export function BandSkeleton({ children }: { children?: ReactNode }) {
  return (
    <section className="band">
      <div className="wrap band-inner">
        <Bar dark w={120} h={11} />
        <Bar dark w="min(520px, 80%)" h={46} r={10} style={{ marginTop: 22 }} />
        <Bar dark w="min(420px, 70%)" h={16} style={{ marginTop: 18 }} />
        {children}
      </div>
    </section>
  );
}
