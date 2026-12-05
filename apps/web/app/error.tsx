"use client";
import { useEffect } from "react";
import Link from "next/link";

// Error boundaries must be Client Components. Next 16 passes retry(), which re-fetches and re-renders the page.
export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div style={{ minHeight: "70vh", display: "grid", placeItems: "center", textAlign: "center", padding: 24 }}>
      <div>
        <p className="eyebrow">Error</p>
        <h1 style={{ fontFamily: "var(--serif)", fontSize: 48, fontWeight: 560, letterSpacing: "-0.02em", margin: "10px 0 12px" }}>
          This page didn’t load.
        </h1>
        <p style={{ color: "var(--muted)", maxWidth: 420, margin: "0 auto 28px" }}>
          The data for this page didn’t come through. Try again, or go back to the markets.
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <button type="button" className="btn btn-ink" onClick={() => retry()}>Try again</button>
          <Link href="/markets" className="btn btn-ghost">Explore markets</Link>
        </div>
      </div>
    </div>
  );
}
