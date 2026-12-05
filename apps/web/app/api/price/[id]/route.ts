import { NextRequest, NextResponse } from "next/server";
import { getPriceSeries } from "@/lib/coingecko";

const ALLOWED_DAYS = new Set([1, 7, 30, 90, 180, 365]);

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const daysParam = Number(req.nextUrl.searchParams.get("days") ?? "30");
  const days = ALLOWED_DAYS.has(daysParam) ? daysParam : 30;
  try {
    const series = await getPriceSeries(id, days);
    if (!series) return NextResponse.json({ error: "No series" }, { status: 404 });
    return NextResponse.json({ ...series, days });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
