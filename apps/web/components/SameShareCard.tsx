import Link from "next/link";
import type { SameShareToken } from "@/lib/types";
import { compact, usd } from "@/lib/format";
import { fmtGap, REGIME_LABEL } from "@/lib/regime";
import AssetAvatar from "./AssetAvatar";
import GapDot from "./GapDot";

function Gap({ t }: { t: SameShareToken }) {
  if (t.premiumPct == null || !t.regime) return <span className="delta flat">—</span>;
  return (
    <span className="prem" title={REGIME_LABEL[t.regime]}>
      <GapDot regime={t.regime} />
      <span className="sr-only">{REGIME_LABEL[t.regime]}, </span>
      {fmtGap(t.premiumPct)}
    </span>
  );
}

/** Every listed token on the same share, side by side: price, gap to the share, 24h volume and
 *  Solana liquidity. Shown only when there's more than one. */
export default function SameShareCard({ ticker, currentId, tokens }: { ticker: string; currentId: string; tokens: SameShareToken[] }) {
  if (tokens.length < 2) return null;
  return (
    <section className="card same-share" aria-labelledby="same-share-title">
      <div className="same-share-head">
        <h3 id="same-share-title" className="card-title">{ticker} tokens compared</h3>
        <span className="same-share-sub">Each one tracks one {ticker} share</span>
      </div>
      <div className="same-share-wide">
        <table className="data same-share-table">
          <thead>
            <tr>
              <th>Token</th>
              <th className="num">Price</th>
              <th className="num">Gap to the share</th>
              <th className="num hide-mobile">24h volume</th>
              <th className="num hide-mobile">Liquidity on Solana</th>
            </tr>
          </thead>
          <tbody>
            {tokens.map((t) => {
              const here = t.id === currentId;
              const who = (
                <>
                  <AssetAvatar src={t.image} name={t.name} symbol={t.symbol} size={28} />
                  <span className="same-share-names">
                    <span className="name">{t.name}</span>
                    <span className="asset-tick">
                      {t.symbol.toUpperCase()}
                      {t.issuer ? `, ${t.issuer}` : ""}
                      {here ? <span className="same-share-here">This page</span> : null}
                    </span>
                  </span>
                </>
              );
              return (
                <tr key={t.id} className={here ? "here" : undefined} aria-current={here ? "page" : undefined}>
                  <td>
                    {here ? (
                      <span className="same-share-who">{who}</span>
                    ) : (
                      <Link href={`/asset/${encodeURIComponent(t.id)}`} className="same-share-who">{who}</Link>
                    )}
                  </td>
                  <td className="num">{usd(t.price)}</td>
                  <td className="num"><Gap t={t} /></td>
                  <td className="num hide-mobile">{compact(t.volume)}</td>
                  <td className="num hide-mobile">{compact(t.liquidityUsd)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <ul className="same-share-list">
        {tokens.map((t) => {
          const here = t.id === currentId;
          const body = (
            <>
              <AssetAvatar src={t.image} name={t.name} symbol={t.symbol} size={28} />
              <span className="same-share-names">
                <span className="name">{t.name}</span>
                <span className="asset-tick">
                  {t.symbol.toUpperCase()}
                  {t.issuer ? `, ${t.issuer}` : ""}
                  {here ? <span className="same-share-here">This page</span> : null}
                </span>
                <span className="same-share-more">
                  {compact(t.volume)} volume, {compact(t.liquidityUsd)} liquidity
                </span>
              </span>
              <span className="same-share-nums">
                <span className="mono">{usd(t.price)}</span>
                <Gap t={t} />
              </span>
            </>
          );
          return (
            <li key={t.id} className={here ? "here" : undefined}>
              {here ? <span className="same-share-row">{body}</span> : <Link href={`/asset/${encodeURIComponent(t.id)}`} className="same-share-row">{body}</Link>}
            </li>
          );
        })}
      </ul>
      <p className="same-share-note">
        A smaller gap means the token is following the share more closely right now. More liquidity means a large order moves its price less.
      </p>
    </section>
  );
}
