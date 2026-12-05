"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import LogoMark from "./LogoMark";

const LINKS = [
  { href: "/app", label: "Dashboard" },
  { href: "/markets", label: "Explore" },
  { href: "/compare", label: "Compare" },
  { href: "/watchlist", label: "Watchlist" },
  { href: "/research", label: "Research" },
];

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}
function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}
function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}
function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" /><path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export default function Header() {
  const path = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const isLanding = path === "/";

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="header">
      <div className="wrap header-inner">
        <Link href="/" className="logo" aria-label="StockChain home">
          <LogoMark />
          <span className="logo-word">
            stock<span>chain</span>
          </span>
        </Link>

        <nav className="nav">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={path.startsWith(l.href) ? "on" : ""}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="header-right">
          {isLanding && (
            <Link href="/app" className="btn btn-lime btn-sm header-cta">
              Open app<ArrowIcon />
            </Link>
          )}
          <button type="button" className="icon-btn" aria-label="Search" onClick={() => { window.location.href = "/markets"; }}>
            <SearchIcon />
          </button>
          <button type="button" className="icon-btn nav-toggle" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((v) => !v)}>
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      {open && (
        <div className="wrap" style={{ paddingBottom: 12 }}>
          <nav className="mobile-menu">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className={path.startsWith(l.href) ? "on" : ""}>
                {l.label}
              </Link>
            ))}
            <Link href="/app" className="mobile-menu-cta">Open the app<ArrowIcon /></Link>
          </nav>
        </div>
      )}
    </header>
  );
}
