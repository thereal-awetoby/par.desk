import { NextRequest, NextResponse } from "next/server";
import { getCompareSeries } from "@/lib/coingecko";

const ALLOWED_DAYS = new Set([1, 7, 30, 90, 180, 365]);

export async function GET(req: NextRequest) {
  const idsParam = req.nextUrl.searchParams.get("ids") ?? "";
  const daysParam = Number(req.nextUrl.searchParams.get("days") ?? "30");
  const ids = [...new Set(idsParam.split(",").map((s) => s.trim()).filter(Boolean))].slice(0, 6);
  const days = ALLOWED_DAYS.has(daysParam) ? daysParam : 30;
  if (ids.length === 0) {
    return NextResponse.json({ error: "Provide at least one id via ?ids=", series: [] }, { status: 400 });
  }
  try {
    const data = await getCompareSeries(ids, days);
    if (data.series.length === 0) {
      return NextResponse.json({ error: "No price history loaded for these ids", series: [] }, { status: 502 });
    }
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message, series: [] }, { status: 502 });
  }
}
