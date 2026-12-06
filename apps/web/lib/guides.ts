// Guides shown on /research, and as cards at the foot of the markets page.

export type Guide = {
  /** Anchor on /research, e.g. /research#what-an-xstock-is */
  slug: string;
  title: string;
  body: string | { label: string; text: string }[];
  source?: { label: string; href: string };
};

export const GUIDES: Guide[] = [
  {
    slug: "what-an-xstock-is",
    title: "What an xStock is",
    body: "xStocks are tokens that track US-listed shares and ETFs. They are tracker certificates issued by Backed Assets (JE) Limited, and each token is backed 1:1 by a share of the underlying stock or ETF, held with a regulated custodian. Tickers end in x, as in NVDAx for NVIDIA. They are offered outside the United States.",
    source: { label: "Solana Foundation", href: "https://solana.com/en/news/case-study-xstocks" },
  },
  {
    slug: "ondo-tokenized-stocks",
    title: "Ondo tokenized stocks",
    body: "Ondo Global Markets brought more than 200 tokenized US stocks and ETFs to Solana in January 2026. Like xStocks, they track the share price, and dividends are reinvested as a larger token balance. Tickers end in on, as in NVDAon for NVIDIA. They are offered outside the United States.",
    source: { label: "Solana Foundation", href: "https://solana.com/en/news/ondo-global-markets-tokenized-stocks-etfs-solana" },
  },
  {
    slug: "the-token-is-not-the-share",
    title: "The token is not the share",
    body: "An xStock gives you the share's price, not the share itself. Dividends are reinvested rather than paid out in cash, and shareholder rights such as voting depend on the issuer's terms.",
    source: { label: "Kraken support", href: "https://support.kraken.com/articles/corporate-actions-xstocks-kraken-app" },
  },
  {
    slug: "premium-and-discount",
    title: "Premium and discount",
    body: "A token can trade above or below the asset it tracks. Par shows the gap as (token price − underlying price) ÷ underlying price, using the latest US market price from Finnhub as the underlying price. A positive number is a premium and a negative one is a discount. Gaps tend to be small while the stock market is open, and wider when it is closed or when on-chain liquidity is thin.",
  },
  {
    slug: "nights-and-weekends",
    title: "Nights and weekends",
    body: "Regular trading on US stock exchanges runs from 9:30 a.m. to 4:00 p.m. Eastern Time on weekdays. The tokens keep trading on-chain outside those hours, so their price moves on what traders expect at the next open.",
  },
  {
    slug: "gold-on-solana",
    title: "Gold on Solana",
    body: "Gold xStock (GLDx) tracks SPDR Gold Shares (GLD), a US-listed fund that holds gold bullion, and each token is backed 1:1 by a GLD share held by a custodian. Its price follows one GLD share, not one ounce of gold. Tokens such as PAX Gold and Tether Gold work differently: each one represents a troy ounce of gold, so they follow the spot price per ounce.",
    source: { label: "Kraken", href: "https://www.kraken.com/xstocks/gldx" },
  },
  {
    slug: "risks-to-weigh",
    title: "Risks to weigh",
    body: [
      { label: "Issuer and custody", text: "the token depends on the issuer holding the underlying asset." },
      { label: "Liquidity", text: "in thin on-chain pools, large trades move the price." },
      { label: "Access", text: "tokenized stocks are not offered in every country, including the United States." },
      { label: "Data", text: "token prices come from CoinGecko and share prices from Finnhub, and both are cached for a few minutes at most." },
    ],
  },
];
