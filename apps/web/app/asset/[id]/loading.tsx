import { Bar } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="wrap asset-page" style={{ padding: "32px 24px 72px" }} aria-busy="true" aria-label="Loading asset">
      <Bar w={130} h={38} r={999} style={{ marginBottom: 26 }} />
      <div className="detail-head">
        <Bar w={56} h={56} r={999} />
        {/* min width makes the price placeholder wrap below on phones, like the real header */}
        <div style={{ flex: 1, minWidth: 200 }}>
          <Bar w="min(360px, 90%)" h={40} r={10} />
          <Bar w={180} h={20} r={6} style={{ marginTop: 14 }} />
        </div>
        <Bar w={220} h={44} r={10} />
      </div>
      <div className="detail-grid">
        <Bar h={420} r={14} />
        <Bar h={420} r={14} />
      </div>
    </div>
  );
}
