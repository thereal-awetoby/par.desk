import { Bar } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading asset">
      <section className="band">
        <div className="wrap band-inner">
          <Bar dark w={200} h={14} style={{ marginBottom: 30 }} />
          <div className="detail-head">
            <Bar dark w={56} h={56} r={999} />
            {/* min width makes the price placeholder wrap below on phones, like the real header */}
            <div style={{ flex: 1, minWidth: 200 }}>
              <Bar dark w="min(360px, 90%)" h={40} r={10} />
              <Bar dark w={180} h={20} r={6} style={{ marginTop: 14 }} />
            </div>
            <Bar dark w={220} h={44} r={10} />
          </div>
        </div>
      </section>
      <div className="wrap asset-page page-body">
        <div className="detail-grid">
          <Bar h={420} r={14} />
          <Bar h={420} r={14} />
        </div>
      </div>
    </div>
  );
}
