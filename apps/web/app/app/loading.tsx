import { Bar, BandSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading markets">
      <BandSkeleton>
        <div className="highlights">
          {[0, 1, 2].map((i) => <Bar key={i} dark h={250} r={16} />)}
          <Bar dark h={117} r={16} style={{ gridColumn: "1 / -1" }} />
        </div>
      </BandSkeleton>
      <section className="app-table">
        <div className="wrap">
          <div className="toolbar">
            <Bar w={420} h={40} r={10} style={{ maxWidth: "100%" }} />
            <Bar w={260} h={40} r={10} style={{ marginLeft: "auto" }} />
          </div>
          {Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton skel-row" />)}
        </div>
      </section>
    </div>
  );
}
