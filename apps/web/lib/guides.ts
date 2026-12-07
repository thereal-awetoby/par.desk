// Guides shown on /research, and as cards at the foot of the markets page.

import { THIN_VOLUME_USD, TIGHT_PCT, WIDE_PCT } from "./regime";
import { TRADE_SIZES } from "./types";

const THIN = `$${THIN_VOLUME_USD.toLocaleString("en-US")}`;
const SIZES = TRADE_SIZES.map((s) => `$${s.toLocaleString("en-US")}`);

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
    body: "A token can trade above or below the asset it tracks. Par shows the gap as (token price − underlying price) ÷ underlying price, using the latest US market price from Finnhub as the underlying price. For tokens that each stand for a troy ounce of gold, such as PAX Gold and Tether Gold, the underlying price is the price of an ounce of gold from CoinGecko. A positive number is a premium and a negative one is a discount. Gaps tend to be small while the stock market is open, and wider when it is closed or when on-chain liquidity is thin.",
  },
  {
    slug: "gap-labels",
    title: "How Par labels the gap",
    body: [
      { label: "Tight", text: `the gap is under ${TIGHT_PCT}%, about what fees and the spread cost on a Solana exchange, so the token is in line with the share.` },
      { label: "Mild premium or discount", text: `${TIGHT_PCT}% to ${WIDE_PCT}% while the US market is open and the token trades at least ${THIN} a day.` },
      { label: "Wide premium or discount", text: `${WIDE_PCT}% or more, on the same terms.` },
      { label: "Dislocated", text: `${TIGHT_PCT}% or more while the market it is compared with is closed (the US market for shares, the gold market for gold tokens), or on a token that traded less than ${THIN} in the last 24 hours, and any gap at all on a token with no trades. One of the two prices is stale, so the gap can't be traded away until both trade again.` },
      { label: "While the market is closed", text: "the share price is the last close, so the gap shows how far the token has moved since. Each asset page shows the gap at that close and how far the token usually moves overnight and over a weekend." },
      { label: "Gold hours", text: "the gold market is shut from Friday 5:00 PM to Sunday 6:00 PM New York time. Par doesn't count short breaks on weekdays or holiday closures." },
    ],
  },
  {
    slug: "cost-to-trade",
    title: "How Par works out the cost to trade",
    body: [
      { label: "The quotes", text: `each tokenized asset's page asks Jupiter, which routes swaps across Solana exchanges, what ${SIZES.join(" and ")} of USDC buy, then what selling those same tokens straight back returns.` },
      { label: "Round trip", text: "the share of the order lost between the two. It covers the spread, price impact and Jupiter's fee, and doesn't depend on any listed price, so a stale price can't skew it." },
      { label: "Each way", text: "half the round trip, as the cost of a buy or a sell on its own. One side can cost more than the other, so it is an estimate." },
      { label: "Against the share", text: "where the token has a share price, the page adds the cost to the gap for a buy and takes it off for a sale, to show where each one lands." },
      { label: "Not counted", text: "Solana network fees, usually under a cent, and any price move between the quote and a trade. Quotes are kept for a minute." },
    ],
  },
  {
    slug: "nights-and-weekends",
    title: "Nights and weekends",
    body: "Regular trading on US stock exchanges runs from 9:30 a.m. to 4:00 p.m. Eastern Time on weekdays. The tokens keep trading on-chain outside those hours, so their price moves on what traders expect at the next open.",
  },
  {
    slug: "gold-on-solana",
    title: "Gold on Solana",
    body: "Gold xStock (GLDx) tracks SPDR Gold Shares (GLD), a US-listed fund that holds gold bullion, and each token is backed 1:1 by a GLD share held by a custodian. Its price follows one GLD share, not one ounce of gold. Tokens such as PAX Gold and Tether Gold work differently: each one represents a troy ounce of gold, so they follow the spot price per ounce. Par compares each of them with CoinGecko's price of gold and labels the gap the way it does for a share. A token that holds a gram of gold, not an ounce, is too far from that price, so Par doesn't show a gap for it.",
    source: { label: "Kraken", href: "https://www.kraken.com/xstocks/gldx" },
  },
  {
    slug: "risks-to-weigh",
    title: "Risks to weigh",
    body: [
      { label: "Issuer and custody", text: "the token depends on the issuer holding the underlying asset." },
      { label: "Liquidity", text: `in thin on-chain pools, large trades move the price. Each tokenized asset's page shows what ${SIZES.map((s) => `a ${s}`).join(" and ")} order cost.` },
      { label: "Access", text: "tokenized stocks are not offered in every country, including the United States." },
      { label: "Data", text: "token prices and the price of gold come from CoinGecko, share prices from Finnhub and trading costs from Jupiter. Prices are cached for a few minutes at most, and quotes for a minute." },
    ],
  },
];
