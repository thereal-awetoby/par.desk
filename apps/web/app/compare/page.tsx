import type { Metadata } from "next";
import CompareSection from "@/components/CompareSection";
import PageBand from "@/components/PageBand";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Compare — Par" };

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const sp = await searchParams;
  const ids = sp.ids ? [...new Set(sp.ids.split(",").map((s) => s.trim()).filter(Boolean))].slice(0, 6) : undefined;

  return (
    <>
      <PageBand
        back="/app"
        eyebrow="Cross-world comparison"
        title={<>One chart.<br />Both worlds.</>}
        sub="Every series is indexed to 100, so a tokenized stock and bitcoin can be read on the same scale. Search to build your own basket."
      />
      <div className="wrap page-body app-chart">
        <CompareSection showPicker initialIds={ids && ids.length > 0 ? ids : undefined} defaultDays={90} />
      </div>
    </>
  );
}
