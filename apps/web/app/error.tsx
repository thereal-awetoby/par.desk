"use client";
import { useEffect } from "react";
import Link from "next/link";

// Error boundaries must be Client Components. Next 16 passes retry(), which re-fetches and re-renders the page.
export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="band band-full">
      <div className="wrap band-inner">
        <p className="eyebrow">Error</p>
        <h1 className="page-title">This page didn’t load.</h1>
        <p className="page-sub">The data for this page didn’t come through. Try again, or go back to the markets.</p>
        <div className="band-ctas">
          <button type="button" className="btn btn-lime" onClick={() => retry()}>Try again</button>
          <Link href="/markets" className="btn btn-ghost-light">Explore markets</Link>
        </div>
      </div>
    </section>
  );
}
