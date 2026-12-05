import type { Metadata } from "next";
import CompareSection from "@/components/CompareSection";
import Reveal from "@/components/Reveal";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Compare — Par" };

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const sp = await searchParams;
  const ids = sp.ids ? [...new Set(sp.ids.split(",").map((s) => s.trim()).filter(Boolean))].slice(0, 6) : undefined;

  return (
    <div className="wrap" style={{ padding: "48px 24px 72px" }}>
      <Reveal>
        <p className="eyebrow">Cross-world comparison</p>
        <h1 className="page-title">One chart.<br />Both worlds.</h1>
        <p className="page-sub">
          Every series is indexed to 100, so a tokenized stock and bitcoin can be read on the same scale. Search to build your own basket.
        </p>
      </Reveal>
      <div style={{ marginTop: 28 }}>
        <Reveal delay={80}>
          <CompareSection showPicker initialIds={ids && ids.length > 0 ? ids : undefined} defaultDays={90} />
        </Reveal>
      </div>
    </div>
  );
}
