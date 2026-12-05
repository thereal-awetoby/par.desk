"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type MouseEvent } from "react";

// How many steps into Par this tab has gone. The header reports every route change;
// back and forward fire popstate first, so those steps count down instead of up.
let depth = -1;
let lastPath: string | null = null;
let popped = false;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    popped = true;
  });
}

export function useTrackNavigation(path: string) {
  useEffect(() => {
    if (path === lastPath) return;
    depth = lastPath === null ? 0 : popped ? Math.max(0, depth - 1) : depth + 1;
    lastPath = path;
    popped = false;
  }, [path]);
}

/** Round back button. Steps back through Par's own history, or opens `fallback` when the page was opened directly. */
export default function BackButton({ fallback, label = "Back" }: { fallback: string; label?: string }) {
  const router = useRouter();

  function onClick(e: MouseEvent<HTMLAnchorElement>) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (depth > 0) {
      e.preventDefault();
      router.back();
    }
  }

  return (
    <Link href={fallback} className="back-btn" aria-label={label} title={label} onClick={onClick}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m14.5 5.5-6.5 6.5 6.5 6.5" />
      </svg>
    </Link>
  );
}
