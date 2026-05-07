import { notFound } from "next/navigation";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { KpiGrid } from "@/components/dashboard/KpiGrid";
import { MonthComparisonCard } from "@/components/dashboard/MonthComparisonCard";
import { SpendLeadsChart } from "@/components/dashboard/SpendLeadsChart";
import { CampaignTable } from "@/components/dashboard/CampaignTable";
import { InsightsSummary } from "@/components/dashboard/InsightsSummary";
import { generateInsightText, buildComparison } from "@/lib/analytics";

interface PageProps {
  params: Promise<{ client: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { client: slug } = await params;
  return { title: `${slug} — Ads Dashboard` };
}

export default async function DashboardPage({ params }: PageProps) {
  const { client: slug } = await params;

  const supabase = createAdminSupabaseClient();

  // Resolve client
  const { data: clientRow } = await supabase
    .from("clients")
    .select("id, name")
    .eq("slug", slug)
    .single();

  if (!clientRow) notFound();

  const now = new Date();
  const thisYear  = now.getFullYear();
  const thisMonth = now.getMonth() + 1;

  // Fetch 5 months of summaries for KPI calculations
  const { data: summaries } = await supabase
    .from("monthly_summaries")
    .select("*")
    .eq("client_id", clientRow.id)
    .order("year",  { ascending: false })
    .order("month", { ascending: false })
    .limit(5);

  const current  = summaries?.find((s) => s.year === thisYear && s.month === thisMonth) ?? null;
  const prevMonth = thisMonth === 1 ? 12 : thisMonth - 1;
  const prevYear  = thisMonth === 1 ? thisYear - 1 : thisYear;
  const previous  = summaries?.find((s) => s.year === prevYear && s.month === prevMonth) ?? null;

  const history3 = (summaries ?? [])
    .filter((s) => !(s.year === thisYear && s.month === thisMonth))
    .filter((s) => !(s.year === prevYear && s.month === prevMonth))
    .slice(0, 3);

  const h3 = (key: keyof typeof current) =>
    history3.map((h) => (h[key] as number | null) ?? null);

  // Build KPI comparison objects
  const kpis = {
    spend:          buildComparison(current?.spend ?? null,          previous?.spend ?? null,          h3("spend")),
    leads:          buildComparison(current?.leads ?? null,          previous?.leads ?? null,          h3("leads")),
    purchases:      buildComparison(current?.purchases ?? null,      previous?.purchases ?? null,      h3("purchases")),
    roas:           buildComparison(current?.roas ?? null,           previous?.roas ?? null,           h3("roas")),
    ctr:            buildComparison(current?.ctr ?? null,            previous?.ctr ?? null,            h3("ctr")),
    cpc:            buildComparison(current?.cpc ?? null,            previous?.cpc ?? null,            h3("cpc")),
    cpm:            buildComparison(current?.cpm ?? null,            previous?.cpm ?? null,            h3("cpm")),
    cost_per_result: buildComparison(current?.cost_per_result ?? null, previous?.cost_per_result ?? null, h3("cost_per_result")),
  };

  // Top campaign for insights text
  const { data: topCampaignMetrics } = await supabase
    .from("daily_metrics")
    .select("entity_id, spend, leads")
    .eq("client_id", clientRow.id)
    .eq("entity_type", "campaign")
    .gte("date", `${thisYear}-${String(thisMonth).padStart(2, "0")}-01`)
    .order("spend", { ascending: false })
    .limit(50);

  // Aggregate to find top campaign
  const campaignTotals = new Map<string, { spend: number; leads: number }>();
  for (const row of topCampaignMetrics ?? []) {
    const prev = campaignTotals.get(row.entity_id) ?? { spend: 0, leads: 0 };
    campaignTotals.set(row.entity_id, { spend: prev.spend + row.spend, leads: prev.leads + row.leads });
  }

  const topCampaignId = [...campaignTotals.entries()].sort((a, b) => b[1].spend - a[1].spend)[0]?.[0];
  const { data: topCampaignRow } = topCampaignId
    ? await supabase.from("campaigns").select("name").eq("meta_campaign_id", topCampaignId).single()
    : { data: null };

  const topCampaignData = topCampaignId ? campaignTotals.get(topCampaignId) : null;

  const monthLabel = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(now);
  const prevLabel  = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" })
    .format(new Date(prevYear, prevMonth - 1, 1));

  const insightText = generateInsightText({
    clientName:       clientRow.name,
    monthLabel,
    spend:            current?.spend ?? 0,
    reach:            0,
    leadsChange:      kpis.leads.momChange,
    roas:             current?.roas ?? null,
    threeMonthRoas:   kpis.roas.threeMonthAvg,
    topCampaignName:  topCampaignRow?.name ?? null,
    topCampaignLeads: topCampaignData?.leads ?? null,
    topCampaignCpl:   topCampaignData && topCampaignData.leads > 0
      ? topCampaignData.spend / topCampaignData.leads
      : null,
  });

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-xl font-bold text-gray-900">{monthLabel} Performance</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {clientRow.name} · Meta Ads
          {current === null && (
            <span className="ml-2 text-amber-600">· No data for this period yet</span>
          )}
        </p>
      </div>

      {/* KPI cards */}
      <KpiGrid kpis={kpis} />

      {/* Month comparison table */}
      <MonthComparisonCard
        currentLabel={monthLabel}
        previousLabel={prevLabel}
        spend={kpis.spend}
        leads={kpis.leads}
        roas={kpis.roas}
        costPerResult={kpis.cost_per_result}
        purchases={kpis.purchases}
      />

      {/* Trend chart */}
      <SpendLeadsChart clientSlug={slug} />

      {/* Campaign table */}
      <CampaignTable clientSlug={slug} />

      {/* Insights */}
      {insightText && <InsightsSummary text={insightText} />}
    </div>
  );
}
