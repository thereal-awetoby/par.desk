import type { Metadata } from "next";
import PageBand from "@/components/PageBand";
import { GUIDES } from "@/lib/guides";

export const metadata: Metadata = { title: "Research — Par" };

const TERMS: { term: string; def: string }[] = [
  { term: "Price", def: "Latest USD price from the CoinGecko API. Lists and charts are cached for a few minutes between requests." },
  { term: "Market cap", def: "Price × circulating supply." },
  { term: "FDV", def: "Fully diluted valuation: price × total supply, the value if every token were in circulation." },
  { term: "24h volume", def: "USD value traded in the last 24 hours across the venues CoinGecko tracks." },
  { term: "Indexed to 100", def: "On the compare chart, every line starts at 100 at the beginning of the selected range. A reading of 112 means the asset is up 12% over that range." },
  { term: "Share price", def: "Latest price of the US-listed stock or fund a token tracks, from Finnhub. It stays at the last trade while the US market is closed." },
  { term: "Gold price", def: "Price of one troy ounce of gold in US dollars, from CoinGecko. Gold tokens such as PAX Gold are compared with it. It stays at Friday's close while the gold market is shut." },
  { term: "Premium / discount", def: "(Token price − underlying price) ÷ underlying price, as a percentage. Shown for tokenized assets when an underlying price is available." },
  { term: "Liquidity", def: "USD value held in the token's trading pools on Solana, from CoinGecko's on-chain data." },
  { term: "Holders", def: "Number of Solana wallets holding the token." },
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
              <article key={g.slug} id={g.slug} className="card guide-card">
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
