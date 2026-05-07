import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { buildComparison, deriveMetrics } from "@/lib/analytics";

// GET /api/dashboard/kpis?client=<slug>
export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("client");
  if (!slug) return NextResponse.json({ error: "client slug required" }, { status: 400 });

  const supabase = createAdminSupabaseClient();

  // Resolve slug to client ID
  const { data: client } = await supabase
    .from("clients")
    .select("id, name")
    .eq("slug", slug)
    .single();

  if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });

  const now  = new Date();
  const thisYear  = now.getFullYear();
  const thisMonth = now.getMonth() + 1;

  // Fetch current month + previous 4 months of summaries
  const { data: summaries } = await supabase
    .from("monthly_summaries")
    .select("*")
    .eq("client_id", client.id)
    .order("year", { ascending: false })
    .order("month", { ascending: false })
    .limit(5);

  if (!summaries?.length) {
    return NextResponse.json({ clientName: client.name, kpis: null, message: "No data yet" });
  }

  // Find current and previous month rows
  const current  = summaries.find((s) => s.year === thisYear && s.month === thisMonth) ?? null;
  const previous = summaries.find((s) => {
    const prevMonth = thisMonth === 1 ? 12 : thisMonth - 1;
    const prevYear  = thisMonth === 1 ? thisYear - 1 : thisYear;
    return s.year === prevYear && s.month === prevMonth;
  }) ?? null;

  // Previous 3 months (for 3-month avg) — exclude current and previous
  const history3 = summaries
    .filter((s) => !(s.year === thisYear && s.month === thisMonth))
    .filter((s) => !(s === previous))
    .slice(0, 3);

  const metrics = ["spend", "leads", "purchases", "roas", "ctr", "cpc", "cpm", "cost_per_result"] as const;

  const kpis = Object.fromEntries(
    metrics.map((key) => [
      key,
      buildComparison(
        current?.[key] ?? null,
        previous?.[key] ?? null,
        history3.map((h) => h[key] ?? null)
      ),
    ])
  );

  // Current month partial-month label
  const daysIntoMonth = now.getDate();
  const totalDays = new Date(thisYear, thisMonth, 0).getDate();
  const isPartial = daysIntoMonth < totalDays;

  const monthLabel = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(now);

  return NextResponse.json({
    clientName: client.name,
    monthLabel,
    isPartialMonth: isPartial,
    daysIntoMonth,
    kpis,
  });
}
