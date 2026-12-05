import { HeadSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="wrap" style={{ padding: "48px 24px 72px" }} aria-busy="true" aria-label="Loading watchlist">
      <HeadSkeleton />
      <div style={{ marginTop: 28 }}>
        {[0, 1, 2].map((i) => <div key={i} className="skeleton skel-row" />)}
      </div>
    </div>
  );
}
