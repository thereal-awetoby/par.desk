import Link from "next/link";
import LogoMark from "./LogoMark";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-inner">
        <div className="footer-top">
          <div className="footer-brand" style={{ maxWidth: 320 }}>
            <div className="logo" style={{ color: "#f5f0e2" }}>
              <LogoMark />
              <span className="logo-word">par</span>
            </div>
            <p className="footer-tag">
              Real-world assets on Solana — tokenized stocks, ETFs and commodities — set against the crypto market. One chart, both worlds.
            </p>
          </div>

          <div className="footer-col">
            <h5>Explore</h5>
            <Link href="/app">Markets</Link>
            <Link href="/compare">Compare</Link>
            <Link href="/watchlist">Watchlist</Link>
            <Link href="/research">Research</Link>
            <Link href="/app?kind=stock">Tokenized stocks</Link>
            <Link href="/app?kind=etf">Tokenized ETFs</Link>
            <Link href="/app?kind=commodity">Commodities</Link>
          </div>

          <div className="footer-col">
            <h5>Data</h5>
            <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">CoinGecko API</a>
            <a href="https://www.coingecko.com/en/categories/tokenized-stock" target="_blank" rel="noreferrer">Tokenized stocks</a>
            <a href="https://finnhub.io" target="_blank" rel="noreferrer">Finnhub</a>
            <a href="https://solana.com" target="_blank" rel="noreferrer">Solana</a>
          </div>

          <div className="footer-col">
            <h5>Methodology</h5>
            <span style={{ fontSize: 14, color: "#8b8171", display: "block", padding: "5px 0" }}>Prices in USD</span>
            <span style={{ fontSize: 14, color: "#8b8171", display: "block", padding: "5px 0" }}>Normalized to 100</span>
            <span style={{ fontSize: 14, color: "#8b8171", display: "block", padding: "5px 0" }}>Solana platform only</span>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Par. Data from CoinGecko and Finnhub.</span>
          <span>For information only — not financial advice. Tokenized assets carry risk.</span>
        </div>
      </div>
    </footer>
  );
}
