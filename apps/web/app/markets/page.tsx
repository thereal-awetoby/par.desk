import { redirect } from "next/navigation";

// Markets now lives on the app's home page; old links keep their tab and search.
export default async function MarketsPage({ searchParams }: { searchParams: Promise<{ kind?: string; q?: string; focus?: string }> }) {
  const sp = await searchParams;
  const qs = new URLSearchParams();
  for (const key of ["kind", "q", "focus"] as const) {
    const v = sp[key];
    if (typeof v === "string" && v) qs.set(key, v);
  }
  const query = qs.toString();
  redirect(query ? `/app?${query}` : "/app");
}
