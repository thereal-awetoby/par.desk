import { NextResponse, type NextRequest } from "next/server";
import { getAssets } from "@/lib/coingecko";
import { usMarketSession } from "@/lib/market-hours";
import { getPremiums, premiumsAvailable, PREMIUM_IDS_LIMIT, PREMIUM_LIMIT } from "@/lib/underlying";
import type { Asset, AssetKind, PremiumsResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

const TOKENIZED: AssetKind[] = ["stock", "etf", "commodity"];

/**
 * Premium or discount of tokenized assets to their shares, with each gap's label and the US
 * market session. The largest tokens by default; ?ids=a,b,c prices those instead, for the
 * watchlist: the largest PREMIUM_IDS_LIMIT of the tokenized ones among them.
 */
export async function GET(req: NextRequest) {
  const session = usMarketSession();
  const ids = req.nextUrl.searchParams.get("ids")?.split(",").map((s) => s.trim()).filter(Boolean);
  const limit = ids ? PREMIUM_IDS_LIMIT : PREMIUM_LIMIT;
  if (!premiumsAvailable()) {
    return NextResponse.json({ available: false, limit, items: [], session } satisfies PremiumsResponse);
  }
  try {
    const lists = await Promise.all(TOKENIZED.map((k) => getAssets(k).catch(() => [] as Asset[])));
    const items = await getPremiums(lists.flat(), { ids, session });
    return NextResponse.json({ available: true, limit, items, session } satisfies PremiumsResponse);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message, items: [] }, { status: 502 });
  }
}
