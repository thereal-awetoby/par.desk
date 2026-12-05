import type { Metadata } from "next";
import PageBand from "@/components/PageBand";

export const metadata: Metadata = { title: "Research — Par" };

type Guide = {
  title: string;
  body: string | { label: string; text: string }[];
  source?: { label: string; href: string };
};

const GUIDES: Guide[] = [
  {
    title: "What an xStock is",
    body: "xStocks are tokens that track US-listed shares and ETFs. They are tracker certificates issued by Backed Assets (JE) Limited, and each token is backed 1:1 by a share of the underlying stock or ETF, held with a regulated custodian. Tickers end in x, as in NVDAx for NVIDIA. They are offered outside the United States.",
    source: { label: "Solana Foundation", href: "https://solana.com/en/news/case-study-xstocks" },
  },
  {
    title: "Ondo tokenized stocks",
    body: "Ondo Global Markets brought more than 200 tokenized US stocks and ETFs to Solana in January 2026. Like xStocks, they track the share price, and dividends are reinvested as a larger token balance. Tickers end in on, as in NVDAon for NVIDIA. They are offered outside the United States.",
    source: { label: "Solana Foundation", href: "https://solana.com/en/news/ondo-global-markets-tokenized-stocks-etfs-solana" },
  },
  {
    title: "The token is not the share",
    body: "An xStock gives you the share's price, not the share itself. Dividends are reinvested rather than paid out in cash, and shareholder rights such as voting depend on the issuer's terms.",
    source: { label: "Kraken support", href: "https://support.kraken.com/articles/corporate-actions-xstocks-kraken-app" },
  },
  {
    title: "Premium and discount",
    body: "A token can trade above or below the asset it tracks. Par shows the gap as (token price − underlying price) ÷ underlying price. A positive number is a premium and a negative one is a discount. Gaps tend to be small while the stock market is open, and wider when it is closed or when on-chain liquidity is thin.",
  },
  {
    title: "Nights and weekends",
    body: "Regular trading on US stock exchanges runs from 9:30 a.m. to 4:00 p.m. Eastern Time on weekdays. The tokens keep trading on-chain outside those hours, so their price moves on what traders expect at the next open.",
  },
  {
    title: "Gold on Solana",
    body: "Gold xStock (GLDx) tracks SPDR Gold Shares (GLD), a US-listed fund that holds gold bullion, and each token is backed 1:1 by a GLD share held by a custodian. Its price follows one GLD share, not one ounce of gold. Tokens such as PAX Gold and Tether Gold work differently: each one represents a troy ounce of gold, so they follow the spot price per ounce.",
    source: { label: "Kraken", href: "https://www.kraken.com/xstocks/gldx" },
  },
  {
    title: "Risks to weigh",
    body: [
      { label: "Issuer and custody", text: "the token depends on the issuer holding the underlying asset." },
      { label: "Liquidity", text: "in thin on-chain pools, large trades move the price." },
      { label: "Access", text: "tokenized stocks are not offered in every country, including the United States." },
      { label: "Data", text: "prices here come from one provider and are cached for a few minutes." },
    ],
  },
];

const TERMS: { term: string; def: string }[] = [
  { term: "Price", def: "Latest USD price from the CoinGecko API. Lists and charts are cached for a few minutes between requests." },
  { term: "Market cap", def: "Price × circulating supply." },
  { term: "FDV", def: "Fully diluted valuation: price × total supply, the value if every token were in circulation." },
  { term: "24h volume", def: "USD value traded in the last 24 hours across the venues CoinGecko tracks." },
  { term: "Indexed to 100", def: "On the compare chart, every line starts at 100 at the beginning of the selected range. A reading of 112 means the asset is up 12% over that range." },
  { term: "Premium / discount", def: "(Token price − underlying price) ÷ underlying price, as a percentage. Shown for tokenized assets when an underlying price is available." },
  { term: "Liquidity", def: "USD value held in the token's on-chain trading pools." },
  { term: "Holders", def: "Number of wallets holding the token." },
];

export default function ResearchPage() {
  return (
    <>
      <PageBand
        back="/app"
        eyebrow="Research"
        title="How tokenized assets work"
        sub="Short guides to the tokenized stocks, ETFs and gold on Par, and to the numbers shown for them."
      />
      <div className="wrap page-body">
        <section aria-labelledby="guides-title" style={{ marginTop: 8 }}>
          <h2 id="guides-title" className="research-h2">Guides</h2>
          <div className="guide-grid">
            {GUIDES.map((g) => (
              <article key={g.title} className="card guide-card">
                <h3>{g.title}</h3>
                {Array.isArray(g.body) ? (
                  <ul>
                    {g.body.map((item) => (
                      <li key={item.label}>
                        <strong>{item.label}:</strong> {item.text}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="about-text">{g.body}</p>
                )}
                {g.source && (
                  <a href={g.source.href} target="_blank" rel="noreferrer" className="guide-source">
                    Source: {g.source.label} ↗
                  </a>
                )}
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="terms-title" style={{ marginTop: 56 }}>
          <h2 id="terms-title" className="research-h2">How Par measures it</h2>
          <div className="card">
            <dl className="glossary">
              {TERMS.map((t) => (
                <div key={t.term} className="glossary-row">
                  <dt>{t.term}</dt>
                  <dd>{t.def}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </div>
    </>
  );
}
