import Link from "next/link";

export default function NotFound() {
  return (
    <section className="band band-full">
      <div className="wrap band-inner">
        <p className="eyebrow">404</p>
        <h1 className="page-title">That page isn’t here.</h1>
        <p className="page-sub">The link may be mistyped or out of date. Head back to the markets and start fresh.</p>
        <div className="band-ctas">
          <Link href="/markets" className="btn btn-lime">Explore markets</Link>
        </div>
      </div>
    </section>
  );
}
