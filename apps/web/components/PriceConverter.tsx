"use client";
import { useEffect, useMemo, useState, type FocusEvent } from "react";
import AssetAvatar from "./AssetAvatar";

/** Crypto the token can be converted into, with the asset whose page shouldn't offer it. */
const CRYPTO = [
  { code: "btc", id: "bitcoin", name: "Bitcoin" },
  { code: "eth", id: "ethereum", name: "Ethereum" },
  { code: "sol", id: "solana", name: "Solana" },
];

/** Codes CoinGecko quotes that people don't hold as money: gold, silver, the IMF's drawing right, and
 *  the bolívar fuerte, which Venezuela replaced in 2018. */
const NOT_MONEY = new Set(["xau", "xag", "xdr", "vef"]);

/** The currency picked last, so the next asset page starts with it. */
const KEY = "par:currency";

interface Currency {
  code: string;
  name: string;
  crypto: boolean;
}

/** Every currency the token has a price in: fiat with US dollars first, then crypto. */
function currencies(prices: Record<string, number>, selfId: string): Currency[] {
  const names = new Intl.DisplayNames(["en"], { type: "currency", fallback: "none" });
  const fiat: Currency[] = [];
  for (const code of Object.keys(prices)) {
    if (!/^[a-z]{3}$/.test(code) || NOT_MONEY.has(code)) continue;
    // Crypto codes have no currency name, so this keeps fiat only.
    const name = names.of(code.toUpperCase());
    if (name) fiat.push({ code, name, crypto: false });
  }
  fiat.sort((a, b) => (a.code === "usd" ? -1 : b.code === "usd" ? 1 : a.code.localeCompare(b.code)));
  const crypto = CRYPTO.filter((c) => prices[c.code] > 0 && c.id !== selfId).map((c) => ({ code: c.code, name: c.name, crypto: true }));
  return [...fiat, ...crypto];
}

const numberFormat = (opts: Intl.NumberFormatOptions) => new Intl.NumberFormat("en-US", opts);

/** A token or crypto amount: 2 decimal places from 1,000, 4 from 1, and 6 significant digits below. */
function tokenAmount(v: number): string {
  const a = Math.abs(v);
  if (a === 0) return "0";
  return numberFormat(a >= 1000 ? { maximumFractionDigits: 2 } : a >= 1 ? { maximumFractionDigits: 4 } : { maximumSignificantDigits: 6 }).format(v);
}

/** Money to the currency's own decimal places (2 for most, none for yen, 3 for dinars), and 4
 *  significant digits below 1. */
function moneyAmount(v: number, code: string): string {
  const a = Math.abs(v);
  if (a === 0) return "0";
  if (a < 1) return numberFormat({ maximumSignificantDigits: 4 }).format(v);
  const places = numberFormat({ style: "currency", currency: code.toUpperCase() }).resolvedOptions().maximumFractionDigits ?? 2;
  return numberFormat({ minimumFractionDigits: places, maximumFractionDigits: places }).format(v);
}

/** The number typed, or null while the entry is empty. Commas are thousands separators. */
function parse(text: string): number | null {
  const s = text.replace(/,/g, "");
  if (!/\d/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** What may be typed: digits, commas, and one decimal point. */
function clean(text: string): string {
  const s = text.replace(/[^\d.,]/g, "");
  const dot = s.indexOf(".");
  return dot < 0 ? s : s.slice(0, dot + 1) + s.slice(dot + 1).replace(/[.,]/g, "");
}

/**
 * What an amount of the token is worth in another currency, and the other way round, at the price on
 * the page. Typing on either side updates the other.
 */
export default function PriceConverter({
  id,
  symbol,
  name,
  image,
  prices,
  lastTraded,
  costLink,
}: {
  id: string;
  symbol: string;
  name: string;
  image: string | null;
  /** The token's price in each currency, from CoinGecko. */
  prices: Record<string, number>;
  /** True when the token didn't trade in the last 24 hours, so its price is the last one traded. */
  lastTraded: boolean;
  /** Link to the cost-to-trade card, when the page has one. */
  costLink: string | null;
}) {
  const options = useMemo(() => currencies(prices, id), [prices, id]);
  const [code, setCode] = useState("usd");
  // What was typed, on which side, and the token amount it comes to, kept unrounded so switching
  // currency doesn't round the amount.
  const [entry, setEntry] = useState<{ side: "token" | "money"; text: string; tokens: number | null }>({ side: "token", text: "1", tokens: 1 });

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(KEY);
    } catch {
      // Storage can be off; the converter starts in US dollars.
    }
    if (saved && options.some((o) => o.code === saved)) setCode(saved);
  }, [options]);

  const cur = options.find((o) => o.code === code) ?? options.find((o) => o.code === "usd");
  if (!cur) return null;
  const rate = prices[cur.code];
  const sym = symbol.toUpperCase();
  const { tokens } = entry;
  const tokenText = entry.side === "token" ? entry.text : tokens == null ? "" : tokenAmount(tokens);
  const moneyText = entry.side === "money" ? entry.text : tokens == null ? "" : cur.crypto ? tokenAmount(tokens * rate) : moneyAmount(tokens * rate, cur.code);

  function typeTokens(raw: string) {
    const text = clean(raw);
    setEntry({ side: "token", text, tokens: parse(text) });
  }

  function typeMoney(raw: string) {
    const text = clean(raw);
    const n = parse(text);
    setEntry({ side: "money", text, tokens: n == null ? null : n / rate });
  }

  function pick(next: string) {
    // Keep the token amount, so a new currency shows what the same holding is worth in it.
    if (entry.side === "money") setEntry({ side: "token", text: tokenText, tokens });
    setCode(next);
    try {
      window.localStorage.setItem(KEY, next);
    } catch {
      // Not kept for the next page; this one still converts.
    }
  }

  const field = {
    type: "text",
    inputMode: "decimal",
    autoComplete: "off",
    spellCheck: false,
    maxLength: 24,
    onFocus: (e: FocusEvent<HTMLInputElement>) => e.currentTarget.select(),
  } as const;

  return (
    <section className="card converter" aria-labelledby="converter-title">
      <h3 id="converter-title" className="card-title">{sym} converter</h3>
      <div className="converter-row">
        <label className="converter-field">
          <input {...field} value={tokenText} aria-label={`Amount in ${sym}`} onChange={(e) => typeTokens(e.target.value)} />
          <span className="converter-unit">
            <AssetAvatar src={image} name={name} symbol={symbol} size={22} />
            {sym}
          </span>
        </label>
        <label className="converter-field">
          <input {...field} value={moneyText} aria-label={`Amount in ${cur.name}`} onChange={(e) => typeMoney(e.target.value)} />
          <span className="converter-currency">
            <span aria-hidden="true">{cur.code.toUpperCase()}</span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
            <select value={cur.code} aria-label="Currency" onChange={(e) => pick(e.target.value)}>
              <optgroup label="Fiat">
                {options.filter((o) => !o.crypto).map((o) => (
                  <option key={o.code} value={o.code}>{`${o.code.toUpperCase()} – ${o.name}`}</option>
                ))}
              </optgroup>
              {options.some((o) => o.crypto) && (
                <optgroup label="Crypto">
                  {options.filter((o) => o.crypto).map((o) => (
                    <option key={o.code} value={o.code}>{`${o.code.toUpperCase()} – ${o.name}`}</option>
                  ))}
                </optgroup>
              )}
            </select>
          </span>
        </label>
      </div>
      <p className="converter-note">
        Approximate, at the {lastTraded ? "last traded" : "current market"} price. Fees and slippage are not included
        {costLink && !lastTraded ? (
          <>
            ; see <a href={costLink}>Cost to trade</a> below for those.
          </>
        ) : (
          "."
        )}
      </p>
    </section>
  );
}
