# Par

Par is a dashboard for tokenized stocks, ETFs and commodities on Solana. It shows how far each token trades from the share it tracks, what a trade costs on Solana, and how the market moves next to crypto.

Live site: [par.asgaya.org](https://par.asgaya.org)

![Par home page](docs/screenshots/home.webp)

## What Par shows

### Markets

Every tokenized stock, ETF and commodity on Solana that CoinGecko lists, next to the 50 largest crypto assets (stablecoins and tokenized assets left out). Each row has the price, the 24-hour, 7-day and 30-day change, market cap and 24-hour volume. For the 40 largest tokens that track a listed share, it also shows the gap to that share.

Above the table are the tokenized market cap against crypto over the last 7 days, the most traded tokens, the biggest 24-hour gainers and the widest gaps.

![Markets page](docs/screenshots/markets.webp)

### Converter

At the top of every asset page, a converter turns an amount of the token into money and back. Type on either side and the other updates at the current price. It works in the 45 fiat currencies CoinGecko quotes, including US dollars, euros, pounds and naira, plus BTC, ETH and SOL. It starts in US dollars and remembers the last currency picked. Fees and slippage are not included.

![NVIDIA xStock page with the converter at the top](docs/screenshots/asset.webp)

### Token vs share price

A tokenized stock tracks a listed share but trades on its own market, so the two prices can drift apart. For xStocks, Ondo and Backpack Securities tokens, and others that CoinGecko groups under a stock or fund, Par gets the share price from Finnhub and shows how far the token is above or below it. The same panel shows whether the US market is open, the gap at the last close, and how far the token moved on a typical night and weekend over the last 30 days. Tokens that each stand for one troy ounce of gold, such as PAX Gold and Tether Gold, are compared with the price of gold from CoinGecko instead, and the gap is labelled the same way.

![NVIDIA xStock next to the NVDA share price](docs/screenshots/gap.webp)

Each gap gets a label:

| Label | When |
| --- | --- |
| Tight | Under 0.5% |
| Mild premium or discount | 0.5% to 2%, with the token and the share both trading |
| Wide premium or discount | 2% or more, with both trading |
| Dislocated | 0.5% or more while the US market is closed, or on a token that traded less than $10,000 in 24 hours. A token with no trades in 24 hours is always Dislocated. |

### Cost to trade

Par asks Jupiter for a quote to buy $1,000 and $5,000 of the token with USDC, then to sell the same tokens straight back. The difference between what goes in and what comes back is the round-trip cost. The estimated cost each way assumes both sides cost the same, compounding across the round trip. Jupiter's quoted fees are included; Solana network fees are not. If other tokens track the same share, they are listed below with their gap, 24-hour volume and liquidity on Solana.

![Cost to trade NVIDIA xStock, and the three NVDA tokens](docs/screenshots/cost-to-trade.webp)

### Compare

Up to six assets on one chart, each indexed to 100, over 1 day, 7 days, 30 days, 90 days or 1 year.

![NVDAX, SPYX, GLDX, BTC and SOL over 30 days](docs/screenshots/compare.webp)

Par also has a watchlist, saved in your browser, and a Research page with short guides on xStocks, Ondo tokens, tokenized gold, how gaps are labelled, how the cost to trade is worked out, and the risks.

The screenshots show the site's data on 6 December 2026.

## Run it locally

Requires Node.js 20.9 or later.

```bash
git clone https://github.com/thereal-awetoby/par.desk.git
cd par.desk
npm ci
# Optional: configure API keys (see below)
cp apps/web/.env.example apps/web/.env.local
npm run dev
```

Then open http://localhost:3200.

For a production build, run `npm run build`, then `npm start`. `npm run typecheck` checks the types.

### API keys

The copy command above creates `apps/web/.env.local` from the empty example. Edit that file to add any keys you have; leave a value blank if you do not have one. All keys are optional. Never commit `.env.local` or share your keys. Restart the server after changing them.

| Variable | With it | Without it |
| --- | --- | --- |
| `COINGECKO_API_KEY` | Higher CoinGecko rate limits. Demo and paid keys both work. | CoinGecko's keyless API, which allows fewer requests |
| `FINNHUB_API_KEY` | Share prices, and with them stock and ETF gaps and labels. A free key works. | No share prices or stock/ETF gaps; other data can still load |
| `JUPITER_API_KEY` | Jupiter allows 60 quotes a minute instead of 30. A free key works. | 30 quotes a minute, shared with anything else calling from the same server address |

The keys are read on the server only. Data availability and rate limits depend on the provider; without a Finnhub key the premiums API also reports itself as unavailable. A production build fetches Google Fonts and requires network access.

## How CoinGecko API is used

Par's server uses CoinGecko's market and coin endpoints for tokenized asset lists, prices, market caps, volumes, price history and converter currencies. It combines tokenized categories with CoinGecko's platform list to identify Solana mint addresses; the RWA endpoints can also match tokens to their underlying stock or fund. CoinGecko's tokenized gold category and USD/XAU prices support gold comparisons. Its on-chain Solana token endpoints supply liquidity and holder counts when available.

The comparison chart indexes CoinGecko price history to 100. Responses are cached in memory for periods appropriate to the data; details are in the table below. A CoinGecko key is optional: the server uses the public API without one, or the appropriate Demo/Pro host and header with a key. Data can be delayed, missing or rate-limited. Finnhub supplies US share prices separately, and Jupiter supplies trade quotes.

## How Solana is used

Par focuses on tokens with Solana mint addresses from CoinGecko, and shows the token's available Solana liquidity and holder data. For the trade-cost estimate, the server asks Jupiter for a quote to swap Solana USDC into a token and another quote to swap the received amount back. The estimate includes quoted swap fees and price impact but excludes Solana network fees.

These are informational quotes only: Par does not connect a wallet, sign or submit transactions, deploy a Solana program, or require an RPC endpoint. The app does not mint or custody tokens. CoinGecko market data may aggregate activity across chains and venues, so it is not necessarily Solana-only.

## How it's built

- Next.js 16 with the App Router, React 19 and TypeScript, in an npm workspace. The app is in `apps/web`.
- The only runtime dependencies are Next.js and React. Charts are SVG drawn in the components, and the styles are plain CSS in `app/globals.css`.
- No database. Server code calls the data sources and keeps each answer in memory for a short time.
- US market hours, holidays and early closes are worked out from NYSE rules in `lib/market-hours.ts`.

| Data | Source | Refreshed after |
| --- | --- | --- |
| Token lists, prices in each currency, market caps, volume | [CoinGecko API](https://www.coingecko.com/en/api) | 5 minutes, 2 on asset pages |
| Which share a token tracks | Token names, then CoinGecko's RWA data | 1 day |
| Liquidity and holders on Solana | CoinGecko on-chain data | 5 minutes |
| US share prices | [Finnhub](https://finnhub.io) | 2 minutes |
| Price of gold, and which tokens are gold | CoinGecko API, its tokenized gold category | 1 minute, 1 hour |
| Cost to trade | [Jupiter](https://jup.ag) | 1 minute |

```
apps/web/
  app/          pages and API routes
  components/   page components
  lib/          data sources, caching, market hours, gap labels
  public/       images
```

## Disclaimer

Par is for information only and is not financial advice. Token structures and rights differ by issuer, and token prices can move away from their reference prices.

Built by Builder Toby ([thereal-awetoby](https://github.com/thereal-awetoby)) and Pinnacle ([PinnacleCryptNG](https://github.com/PinnacleCryptNG)).
