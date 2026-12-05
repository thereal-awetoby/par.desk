import { BandSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading watchlist">
      <BandSkeleton />
      <div className="wrap page-body">
        {[0, 1, 2].map((i) => <div key={i} className="skeleton skel-row" />)}
      </div>
    </div>
  );
}
