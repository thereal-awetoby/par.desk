import { Bar } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard">
      <section className="hero">
        <div className="wrap">
          <div className="hero-inner">
            <Bar dark w={300} h={11} />
            <Bar dark w="min(640px, 90%)" h={64} r={12} style={{ marginTop: 26 }} />
            <Bar dark w="min(520px, 80%)" h={18} style={{ marginTop: 24 }} />
            <Bar dark h={110} r={14} style={{ marginTop: 56 }} />
          </div>
          <Bar dark h={440} r={14} style={{ marginBottom: 64 }} />
        </div>
      </section>
      <section className="section-slim">
        <div className="wrap grid-4">
          {[0, 1, 2, 3].map((i) => <Bar key={i} h={140} r={14} />)}
        </div>
      </section>
    </div>
  );
}
