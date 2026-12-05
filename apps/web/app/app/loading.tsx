import { Bar, BandSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard">
      <BandSkeleton>
        <Bar dark h={110} r={14} style={{ marginTop: 36 }} />
      </BandSkeleton>
      <section className="app-chart">
        <div className="wrap">
          <Bar dark h={440} r={14} />
        </div>
      </section>
      <section className="section-slim">
        <div className="wrap worlds">
          {[0, 1, 2, 3].map((i) => <Bar key={i} h={220} r={14} />)}
        </div>
      </section>
    </div>
  );
}
