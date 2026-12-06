import { NextResponse } from "next/server";
import { getAssets } from "@/lib/coingecko";
import { getPremiums, premiumsAvailable, PREMIUM_LIMIT } from "@/lib/underlying";
import type { Asset, AssetKind, PremiumsResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

const TOKENIZED: AssetKind[] = ["stock", "etf", "commodity"];

/** Premium or discount of the largest tokenized assets to their shares, for the markets page. */
export async function GET() {
  if (!premiumsAvailable()) {
    return NextResponse.json({ available: false, limit: PREMIUM_LIMIT, items: [] } satisfies PremiumsResponse);
  }
  try {
    const lists = await Promise.all(TOKENIZED.map((k) => getAssets(k).catch(() => [] as Asset[])));
    const items = await getPremiums(lists.flat());
    return NextResponse.json({ available: true, limit: PREMIUM_LIMIT, items } satisfies PremiumsResponse);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message, items: [] }, { status: 502 });
  }
}
