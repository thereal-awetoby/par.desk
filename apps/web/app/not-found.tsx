import Link from "next/link";

export default function NotFound() {
  return (
    <div style={{ minHeight: "70vh", display: "grid", placeItems: "center", textAlign: "center", padding: 24 }}>
      <div>
        <p className="eyebrow">404</p>
        <h1 style={{ fontFamily: "var(--serif)", fontSize: 48, fontWeight: 560, letterSpacing: "-0.02em", margin: "10px 0 12px" }}>
          That page isn’t here.
        </h1>
        <p style={{ color: "var(--muted)", maxWidth: 420, margin: "0 auto 28px" }}>
          The link may be mistyped or out of date. Head back to the markets and start fresh.
        </p>
        <Link href="/markets" className="btn btn-ink" style={{ display: "inline-flex" }}>Explore markets</Link>
      </div>
    </div>
  );
}
