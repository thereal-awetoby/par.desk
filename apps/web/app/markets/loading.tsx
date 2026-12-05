import { Bar, BandSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading markets">
      <BandSkeleton />
      <div className="wrap page-body">
        <div className="toolbar">
          <Bar w={420} h={40} r={10} style={{ maxWidth: "100%" }} />
          <Bar w={260} h={40} r={10} style={{ marginLeft: "auto" }} />
        </div>
        {Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton skel-row" />)}
      </div>
    </div>
  );
}
