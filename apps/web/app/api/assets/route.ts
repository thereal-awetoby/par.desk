import { NextRequest, NextResponse } from "next/server";
import { getAssets, KIND_LABEL } from "@/lib/coingecko";
import type { AssetKind } from "@/lib/types";

const KINDS: AssetKind[] = ["stock", "etf", "commodity", "crypto"];

export async function GET(req: NextRequest) {
  const kindParam = req.nextUrl.searchParams.get("kind") ?? "stock";
  const kind = (KINDS as string[]).includes(kindParam) ? (kindParam as AssetKind) : "stock";
  try {
    const assets = await getAssets(kind);
    return NextResponse.json({ kind, label: KIND_LABEL[kind], count: assets.length, assets });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message, assets: [] }, { status: 502 });
  }
}
