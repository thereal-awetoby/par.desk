"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import LogoMark from "./LogoMark";

const LINKS = [
  { href: "/app", label: "Dashboard" },
  { href: "/markets", label: "Markets" },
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
        <Link href="/" className="logo" aria-label="Par home">
          <LogoMark />
          <span className="logo-word">par</span>
        </Link>

        <Link href="/markets?focus=search" className="search-pill" aria-label="Search assets">
          <span className="search-pill-text">Search stocks, ETFs, gold, crypto</span>
          <span className="search-pill-go" aria-hidden="true"><ArrowIcon /></span>
        </Link>

        <nav className="nav" aria-label="Main">
          {LINKS.map((l) => {
            const on = path.startsWith(l.href);
            return (
              <Link key={l.href} href={l.href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="header-right">
          <Link href="/markets?focus=search" className="icon-btn" aria-label="Search assets">
            <SearchIcon />
          </Link>
          <button type="button" className="icon-btn nav-toggle" aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((v) => !v)}>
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
