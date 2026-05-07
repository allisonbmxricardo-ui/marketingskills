import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/server";

// GET /api/dashboard/campaigns?client=<slug>
// Returns campaign-level metrics for the current month.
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

  const now = new Date();
  const startOfMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;

  // Aggregate daily_metrics by campaign for current month
  const { data: metrics } = await supabase
    .from("daily_metrics")
    .select("entity_id, spend, impressions, reach, clicks, leads, purchases, roas")
    .eq("client_id", client.id)
    .eq("entity_type", "campaign")
    .gte("date", startOfMonth);

  // Aggregate by entity_id
  const aggregated = new Map<string, {
    spend: number; impressions: number; reach: number;
    clicks: number; leads: number; purchases: number; roasSum: number; roasCount: number;
  }>();

  for (const row of metrics ?? []) {
    const existing = aggregated.get(row.entity_id) ?? {
      spend: 0, impressions: 0, reach: 0, clicks: 0, leads: 0,
      purchases: 0, roasSum: 0, roasCount: 0,
    };
    aggregated.set(row.entity_id, {
      spend:       existing.spend       + row.spend,
      impressions: existing.impressions + row.impressions,
      reach:       existing.reach       + row.reach,
      clicks:      existing.clicks      + row.clicks,
      leads:       existing.leads       + row.leads,
      purchases:   existing.purchases   + row.purchases,
      roasSum:     existing.roasSum     + (row.roas ?? 0),
      roasCount:   existing.roasCount   + (row.roas !== null ? 1 : 0),
    });
  }

  // Fetch campaign names
  const campaignIds = [...aggregated.keys()];
  const { data: campaigns } = await supabase
    .from("campaigns")
    .select("meta_campaign_id, name, status, objective")
    .eq("client_id", client.id)
    .in("meta_campaign_id", campaignIds);

  const nameMap = Object.fromEntries(
    (campaigns ?? []).map((c) => [c.meta_campaign_id, { name: c.name, status: c.status, objective: c.objective }])
  );

  const rows = [...aggregated.entries()].map(([id, totals]) => {
    const meta = nameMap[id] ?? { name: id, status: "UNKNOWN", objective: null };
    const results = totals.leads > 0 ? totals.leads : totals.purchases;
    return {
      id,
      name:          meta.name,
      status:        meta.status,
      objective:     meta.objective,
      spend:         totals.spend,
      impressions:   totals.impressions,
      reach:         totals.reach,
      clicks:        totals.clicks,
      ctr:           totals.impressions > 0 ? (totals.clicks / totals.impressions) * 100 : null,
      cpc:           totals.clicks > 0 ? totals.spend / totals.clicks : null,
      cpm:           totals.impressions > 0 ? (totals.spend / totals.impressions) * 1000 : null,
      leads:         totals.leads,
      purchases:     totals.purchases,
      roas:          totals.roasCount > 0 ? totals.roasSum / totals.roasCount : null,
      costPerResult: results > 0 ? totals.spend / results : null,
    };
  }).sort((a, b) => b.spend - a.spend);

  return NextResponse.json({ data: rows });
}
