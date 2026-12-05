import { Bar, HeadSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="wrap" style={{ padding: "48px 24px 72px" }} aria-busy="true" aria-label="Loading markets">
      <HeadSkeleton />
      <div className="toolbar" style={{ marginTop: 28 }}>
        <Bar w={420} h={40} r={10} style={{ maxWidth: "100%" }} />
        <Bar w={260} h={40} r={10} style={{ marginLeft: "auto" }} />
      </div>
      {Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton skel-row" />)}
    </div>
  );
}
