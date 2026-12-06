import { cached } from "./cache";
import type { TradeCost } from "./types";

// JUPITER_API_KEY is optional. Without it Jupiter allows 30 quotes a minute, shared with anything
// else calling from the same server address; a free key from developers.jup.ag/portal allows 60.
const JUPITER_KEY = process.env.JUPITER_API_KEY?.trim() || undefined;
const ORDER_URL = "https://api.jup.ag/swap/v2/order";

/** USDC on Solana. Every order Par quotes is a swap from or to it. */
export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
/** USDC has 6 decimals. */
const USDC_UNITS = 1_000_000;

export class JupiterError extends Error {
  /** "busy": Jupiter's rate limit is used up for now. "failed": anything else. */
  readonly reason: "busy" | "failed";
  constructor(message: string, reason: "busy" | "failed") {
    super(message);
    this.reason = reason;
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Jupiter counts calls over a sliding minute, so a page's quotes can go out together as long as
// the minute's total stays under the limit. Held on globalThis so every route bundle shares it.
const PER_MINUTE = JUPITER_KEY ? 55 : 28;
const g = globalThis as unknown as { __jupiterCalls?: number[] };
const recent = (g.__jupiterCalls ??= []);

// A quote pair gives up after this long, so the route answers inside the 10 seconds many hosts
// allow a function. Quotes usually take well under a second each.
const DEADLINE_MS = 9000;
/** Time kept back for the calls themselves when waiting for the allowance or a rate limit. */
const CALL_MS = 2500;

/** Takes `n` calls from this minute's allowance together, waiting for them to free up if that
 *  leaves time to make the calls before `deadline`. */
async function jupiterTurn(n: number, deadline: number): Promise<void> {
  for (;;) {
    const now = Date.now();
    while (recent.length && recent[0] <= now - 60_000) recent.shift();
    if (recent.length + n <= PER_MINUTE) {
      for (let i = 0; i < n; i++) recent.push(now);
      return;
    }
    const wait = recent[recent.length + n - PER_MINUTE - 1] + 60_000 - now;
    if (now + wait + CALL_MS > deadline) throw new JupiterError("Jupiter's limit for this minute is used up", "busy");
    await sleep(wait + 10);
  }
}

interface JupiterOrder {
  /** What the swap gives, in the output token's smallest unit, after Jupiter's fee. */
  outAmount?: string;
  /** Jupiter's fee on the swap, in basis points. */
  feeBps?: number | string;
}

/** Jupiter's quote for swapping `amount` of one token (in its smallest unit) for another, on a call
 *  already taken from the allowance. Null when Jupiter has no route for the swap. */
async function quote(
  inputMint: string,
  outputMint: string,
  amount: string,
  deadline: number,
): Promise<{ out: string; feeBps: number | null } | null> {
  const url = `${ORDER_URL}?inputMint=${encodeURIComponent(inputMint)}&outputMint=${encodeURIComponent(outputMint)}&amount=${amount}`;
  for (let attempt = 0; ; attempt++) {
    if (attempt > 0) await jupiterTurn(1, deadline);
    const left = deadline - Date.now();
    if (left < 300) throw new JupiterError("Jupiter took too long to quote", "failed");
    let res: Response;
    try {
      res = await fetch(url, {
        headers: JUPITER_KEY ? { "x-api-key": JUPITER_KEY } : undefined,
        cache: "no-store",
        signal: AbortSignal.timeout(Math.min(6000, left)),
      });
    } catch (e) {
      throw new JupiterError(`Jupiter quote: ${(e as Error).message}`, "failed");
    }
    if (res.status === 429) {
      // x-ratelimit-reset is when the window frees up, in Unix seconds.
      const reset = Number(res.headers.get("x-ratelimit-reset")) * 1000;
      const wait = reset > Date.now() ? reset - Date.now() : 2000;
      if (attempt === 0 && Date.now() + wait + CALL_MS <= deadline) {
        await sleep(wait);
        continue;
      }
      throw new JupiterError("Jupiter is limiting requests", "busy");
    }
    // A 400 is Jupiter saying it can't route this swap, for example a token with no pools.
    if (res.status === 400) return null;
    if (!res.ok) throw new JupiterError(`Jupiter quote → HTTP ${res.status}`, "failed");
    const body = (await res.json().catch(() => null)) as JupiterOrder | null;
    const out = body?.outAmount;
    if (!out || !/^\d+$/.test(out) || /^0+$/.test(out)) return null;
    const fee = body?.feeBps == null ? NaN : Number(body.feeBps);
    return { out, feeBps: Number.isFinite(fee) ? fee : null };
  }
}

/**
 * What buying `usd` of a token with USDC and selling the same tokens straight back costs, from two
 * Jupiter quotes: the spread, price impact and Jupiter's fee. It needs no reference price, so a
 * stale listed price doesn't skew it. Kept for a minute. Null when Jupiter can't route either swap.
 */
export function getTradeCost(mint: string, usd: number): Promise<TradeCost | null> {
  return cached(`trade-cost:${mint}:${usd}`, 60_000, async () => {
    const deadline = Date.now() + DEADLINE_MS;
    // Both calls come from the allowance up front, so a buy is never quoted without its sell.
    await jupiterTurn(2, deadline - CALL_MS);
    const buy = await quote(USDC_MINT, mint, String(Math.round(usd * USDC_UNITS)), deadline);
    if (!buy) return null;
    const sell = await quote(mint, USDC_MINT, buy.out, deadline);
    if (!sell) return null;
    const back = Number(sell.out) / USDC_UNITS;
    const kept = back / usd;
    return {
      usd,
      back,
      roundTripPct: (1 - kept) * 100,
      eachWayPct: (1 - Math.sqrt(kept)) * 100,
      feeBps: { buy: buy.feeBps, sell: sell.feeBps },
      quotedAt: Date.now(),
    };
  });
}
