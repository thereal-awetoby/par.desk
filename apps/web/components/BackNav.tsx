import Link from "next/link";

/**
 * Polished back navigation: a pill button with an arrow plus an optional
 * breadcrumb trail. Server-component safe (no client hooks).
 */
export default function BackNav({
  href,
  label,
  crumbs,
}: {
  href: string;
  label: string;
  crumbs?: { label: string; href?: string }[];
}) {
  return (
    <div className="backnav">
      <Link href={href} className="backnav-btn">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M19 12H5" /><path d="m11 18-6-6 6-6" />
        </svg>
        {label}
      </Link>
      {crumbs && crumbs.length > 0 && (
        <nav className="crumbs" aria-label="Breadcrumb">
          {crumbs.map((c, i) => {
            const last = i === crumbs.length - 1;
            return (
              <span key={i} className="crumb">
                {c.href && !last ? (
                  <Link href={c.href}>{c.label}</Link>
                ) : (
                  <span className={last ? "on" : ""}>{c.label}</span>
                )}
                {!last && <span className="sep" aria-hidden="true">/</span>}
              </span>
            );
          })}
        </nav>
      )}
    </div>
  );
}
