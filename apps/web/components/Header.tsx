"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import LogoMark from "./LogoMark";
import { useTrackNavigation } from "./BackButton";

const LINKS = [
  { href: "/app", label: "Dashboard" },
  { href: "/markets", label: "Markets" },
  { href: "/compare", label: "Compare" },
  { href: "/watchlist", label: "Watchlist" },
  { href: "/research", label: "Research" },
];

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}
function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}
function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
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
  const router = useRouter();
  const isLanding = path === "/";
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useTrackNavigation(path);

  // A new page closes the menu and the search bar.
  useEffect(() => {
    setOpen(false);
    setSearching(false);
    setQuery("");
  }, [path]);

  // Transparent over the sculpture at the top of the page, dark glass once the page scrolls.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open && !searching) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      setSearching(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, searching]);

  useEffect(() => {
    if (searching) inputRef.current?.focus();
  }, [searching]);

  function onSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/markets?q=${encodeURIComponent(q)}` : "/markets?focus=search");
    setSearching(false);
  }

  return (
    <header className={scrolled || open || searching ? "header solid" : "header"}>
      <div className="wrap header-inner">
        <Link href="/" className="logo" aria-label="Par home">
          <LogoMark />
          <span className="logo-word">par</span>
        </Link>

        <div className="header-search">
          {searching && !isLanding && (
            <form className="search-pill" role="search" onSubmit={onSearch}>
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search stocks, ETFs, gold, crypto"
                aria-label="Search assets"
                autoComplete="off"
              />
              <button type="submit" className="search-pill-go" aria-label="Search">
                <ArrowIcon />
              </button>
            </form>
          )}
        </div>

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

        <div className="header-tools">
          {!isLanding && (
            <button
              type="button"
              className="icon-btn search-toggle"
              aria-expanded={searching}
              aria-label={searching ? "Close search" : "Search assets"}
              onClick={() => {
                setSearching((v) => !v);
                setOpen(false);
              }}
            >
              {searching ? <CloseIcon /> : <SearchIcon />}
            </button>
          )}
          <button
            type="button"
            className="icon-btn nav-toggle"
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => {
              setOpen((v) => !v);
              setSearching(false);
            }}
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      {open && (
        <div className="mobile-menu-wrap">
          <div className="wrap">
            <nav className="mobile-menu">
              {LINKS.map((l) => (
                <Link key={l.href} href={l.href} className={path.startsWith(l.href) ? "on" : ""}>
                  {l.label}
                </Link>
              ))}
              {isLanding && <Link href="/app" className="mobile-menu-cta">Open the app<ArrowIcon /></Link>}
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
