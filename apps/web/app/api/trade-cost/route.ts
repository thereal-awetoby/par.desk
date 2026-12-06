import { NextResponse, type NextRequest } from "next/server";
import { getTradeCost, JupiterError, USDC_MINT } from "@/lib/jupiter";
import { TRADE_SIZES, type TradeCostResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

/** A Solana address: 32 to 44 base58 characters. */
const MINT = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

/**
 * What buying ?usd= of the Solana token ?mint= with USDC and selling it straight back costs, from
 * Jupiter quotes. `cost` is null when Jupiter can't route the swap. A 503 with reason "busy" means
 * Jupiter's rate limit is used up for now.
 */
export async function GET(req: NextRequest) {
  const mint = req.nextUrl.searchParams.get("mint")?.trim() ?? "";
  const usd = Number(req.nextUrl.searchParams.get("usd"));
  if (!MINT.test(mint) || mint === USDC_MINT || !(TRADE_SIZES as readonly number[]).includes(usd)) {
    return NextResponse.json({ error: `Pass a Solana token mint other than USDC and an order size of ${TRADE_SIZES.join(" or ")}` }, { status: 400 });
  }
  try {
    const cost = await getTradeCost(mint, usd);
    return NextResponse.json({ cost } satisfies TradeCostResponse);
  } catch (e) {
    const busy = e instanceof JupiterError && e.reason === "busy";
    return NextResponse.json({ error: (e as Error).message, reason: busy ? "busy" : "failed" }, { status: busy ? 503 : 502 });
  }
}
