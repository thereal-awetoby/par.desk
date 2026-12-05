"use client";
import { useState } from "react";

export default function AssetAvatar({
  src,
  name,
  symbol,
  size = 34,
}: {
  src: string | null;
  name: string;
  symbol: string;
  size?: number;
}) {
  const [err, setErr] = useState(false);
  const initials = (symbol || name || "?").replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() || "?";
  const showImg = src && !err;
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.4 }} aria-hidden="true">
      {showImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" onError={() => setErr(true)} />
      ) : (
        initials
      )}
    </span>
  );
}
