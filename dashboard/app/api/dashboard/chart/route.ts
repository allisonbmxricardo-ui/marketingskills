import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/server";

// GET /api/dashboard/chart?client=<slug>
// Returns 12 months of spend + leads for the trend chart.
export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("client");
  if (!slug) return NextResponse.json({ error: "client slug required" }, { status: 400 });

  const supabase = createAdminSupabaseClient();

  const { data: client } = await supabase
    .from("clients")
    .select("id")
    .eq("slug", slug)
    .single();

  if (!client) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { data: summaries } = await supabase
    .from("monthly_summaries")
    .select("year, month, spend, leads, purchases, impressions, clicks")
    .eq("client_id", client.id)
    .order("year", { ascending: true })
    .order("month", { ascending: true })
    .limit(12);

  const chartData = (summaries ?? []).map((s) => ({
    month: new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" })
      .format(new Date(s.year, s.month - 1, 1)),
    spend:       s.spend,
    leads:       s.leads,
    purchases:   s.purchases,
    impressions: s.impressions,
    clicks:      s.clicks,
  }));

  return NextResponse.json({ data: chartData });
}
