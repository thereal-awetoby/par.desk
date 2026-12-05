"use client";
import { useId } from "react";
import { toggleWatch, useWatchlist, WATCHLIST_KEY } from "@/lib/watchlist";
import InlineScript from "./InlineScript";

const LABEL_OFF = "Add to watchlist";
const LABEL_ON = "On watchlist";

function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.75 1-5.8L3.5 9.7l5.9-.9L12 3.5z" />
    </svg>
  );
}

/** A value embedded in the inline script; "<" is escaped so it can't close the tag. */
const js = (v: string) => JSON.stringify(v).replace(/</g, "\\u003c");

export default function WatchButton({ id }: { id: string }) {
  const ids = useWatchlist();
  const on = ids?.includes(id) ?? false;
  const domId = useId();

  return (
    <>
      <button
        id={domId}
        type="button"
        className={on ? "watch-btn on" : "watch-btn"}
        onClick={() => toggleWatch(id)}
        suppressHydrationWarning
      >
        <StarIcon />
        <span className="watch-label" suppressHydrationWarning>
          {on ? LABEL_ON : LABEL_OFF}
        </span>
      </button>
      {/* On a full page load, show the saved state before first paint instead of after hydration. */}
      <InlineScript
        html={`(function(){try{var l=JSON.parse(localStorage.getItem(${js(WATCHLIST_KEY)})||"[]");if(!Array.isArray(l)||l.indexOf(${js(id)})<0)return;var b=document.getElementById(${js(domId)});if(!b)return;b.className="watch-btn on";var s=b.querySelector(".watch-label");if(s)s.textContent=${js(LABEL_ON)}}catch(e){}})()`}
      />
    </>
  );
}
