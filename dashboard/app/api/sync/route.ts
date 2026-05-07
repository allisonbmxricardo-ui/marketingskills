import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { waitUntil } from "@vercel/functions";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { decrypt } from "@/lib/crypto";
import {
  fetchAccountInsights,
  fetchCampaignInsights,
  fetchAdSetInsights,
  fetchAdInsights,
  fetchCampaigns,
  fetchAdSets,
  fetchAds,
  extractLeads,
  extractPurchases,
  extractPurchaseValue,
} from "@/lib/meta/api";
import type { MetaInsight } from "@/lib/meta/types";

// POST /api/sync
// Called by GitHub Actions every 6 hours (Bearer SYNC_SECRET).
// Responds immediately with 200, then processes in the background via waitUntil.
export async function POST(request: NextRequest) {
  // Authenticate the caller
  const authHeader = request.headers.get("Authorization");
  if (authHeader !== `Bearer ${process.env.SYNC_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({})) as { clientId?: string };

  // Queue sync to run after response is sent
  waitUntil(runSync(body.clientId));

  return NextResponse.json({ queued: true, clientId: body.clientId ?? "all" });
}

// ─── Main sync orchestrator ───────────────────────────────────────────────────

async function runSync(specificClientId?: string) {
  const supabase = createAdminSupabaseClient();

  // Fetch all active connections (or just for a specific client)
  let query = supabase
    .from("meta_connections")
    .select("*, clients(id, slug, name)")
    .eq("is_active", true);

  if (specificClientId) {
    query = query.eq("client_id", specificClientId);
  }

  const { data: connections, error } = await query;

  if (error || !connections?.length) {
    console.error("Sync: no active connections found", error?.message);
    return;
  }

  // Process each connection sequentially to stay within rate limits
  for (const conn of connections) {
    await syncConnection(conn, supabase);
  }
}

async function syncConnection(
  conn: {
    id: string;
    client_id: string;
    ad_account_id: string;
    access_token_enc: string;
    clients: { id: string; slug: string; name: string } | null;
  },
  supabase: ReturnType<typeof createAdminSupabaseClient>
) {
  const clientId = conn.client_id;

  // Create sync log entry
  const { data: logRow } = await supabase
    .from("sync_logs")
    .insert({ client_id: clientId, status: "running" })
    .select()
    .single();

  const logId = logRow?.id;
  let recordsSynced = 0;

  try {
    // Decrypt the access token (server-side only)
    const token      = decrypt(conn.access_token_enc);
    const accountId  = conn.ad_account_id;

    // 1. Sync structure (campaigns, ad sets, ads)
    await syncStructure(supabase, clientId, accountId, token);

    // 2. Sync yesterday's metrics at all levels
    const [accountInsights, campaignInsights, adsetInsights, adInsights] =
      await Promise.all([
        fetchAccountInsights(accountId,  token, "yesterday"),
        fetchCampaignInsights(accountId, token, "yesterday"),
        fetchAdSetInsights(accountId,    token, "yesterday"),
        fetchAdInsights(accountId,       token, "yesterday"),
      ]);

    const allInsights: Array<{ level: "account" | "campaign" | "adset" | "ad"; data: MetaInsight[] }> = [
      { level: "account",  data: accountInsights  },
      { level: "campaign", data: campaignInsights },
      { level: "adset",    data: adsetInsights    },
      { level: "ad",       data: adInsights       },
    ];

    for (const { level, data } of allInsights) {
      const rows = data.map((insight) => insightToMetricRow(clientId, level, insight));
      if (rows.length === 0) continue;

      const { error } = await supabase
        .from("daily_metrics")
        .upsert(rows, { onConflict: "client_id,entity_type,entity_id,date" });

      if (error) throw error;
      recordsSynced += rows.length;
    }

    // 3. Recalculate monthly summaries for the current and previous month
    await recalculateMonthlySummaries(supabase, clientId);

    // 4. Update token refresh timestamp
    await supabase
      .from("meta_connections")
      .update({ last_refreshed_at: new Date().toISOString() })
      .eq("id", conn.id);

    // Mark success
    if (logId) {
      await supabase
        .from("sync_logs")
        .update({ status: "success", completed_at: new Date().toISOString(), records_synced: recordsSynced })
        .eq("id", logId);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`Sync failed for client ${clientId}:`, message);

    if (logId) {
      await supabase
        .from("sync_logs")
        .update({ status: "failed", completed_at: new Date().toISOString(), error_message: message })
        .eq("id", logId);
    }
  }
}

// ─── Structure sync ───────────────────────────────────────────────────────────

async function syncStructure(
  supabase: ReturnType<typeof createAdminSupabaseClient>,
  clientId: string,
  accountId: string,
  token: string
) {
  const [campaigns, adSets, ads] = await Promise.all([
    fetchCampaigns(accountId, token),
    fetchAdSets(accountId,    token),
    fetchAds(accountId,       token),
  ]);

  // Upsert campaigns
  if (campaigns.length > 0) {
    await supabase.from("campaigns").upsert(
      campaigns.map((c) => ({
        client_id:        clientId,
        meta_campaign_id: c.id,
        name:             c.name,
        status:           c.status,
        objective:        c.objective ?? null,
        created_time:     c.created_time ?? null,
      })),
      { onConflict: "meta_campaign_id" }
    );
  }

  // Build campaign_id lookup for ad sets
  const { data: dbCampaigns } = await supabase
    .from("campaigns")
    .select("id, meta_campaign_id")
    .eq("client_id", clientId);

  const campaignIdMap = Object.fromEntries(
    (dbCampaigns ?? []).map((c) => [c.meta_campaign_id, c.id])
  );

  // Upsert ad sets
  if (adSets.length > 0) {
    await supabase.from("ad_sets").upsert(
      adSets
        .filter((a) => campaignIdMap[a.campaign_id])
        .map((a) => ({
          client_id:    clientId,
          campaign_id:  campaignIdMap[a.campaign_id],
          meta_adset_id: a.id,
          name:         a.name,
          status:       a.status,
          daily_budget: a.daily_budget ? parseFloat(a.daily_budget) / 100 : null,
        })),
      { onConflict: "meta_adset_id" }
    );
  }

  // Build adset_id lookup for ads
  const { data: dbAdSets } = await supabase
    .from("ad_sets")
    .select("id, meta_adset_id")
    .eq("client_id", clientId);

  const adSetIdMap = Object.fromEntries(
    (dbAdSets ?? []).map((a) => [a.meta_adset_id, a.id])
  );

  // Upsert ads
  if (ads.length > 0) {
    await supabase.from("ads").upsert(
      ads
        .filter((a) => adSetIdMap[a.adset_id])
        .map((a) => ({
          client_id:   clientId,
          ad_set_id:   adSetIdMap[a.adset_id],
          meta_ad_id:  a.id,
          name:        a.name,
          status:      a.status,
          creative_url: a.creative?.thumbnail_url ?? a.creative?.image_url ?? null,
          creative_id:  a.creative?.id ?? null,
        })),
      { onConflict: "meta_ad_id" }
    );
  }
}

// ─── Insight → DB row mapping ─────────────────────────────────────────────────

function insightToMetricRow(
  clientId: string,
  level: "account" | "campaign" | "adset" | "ad",
  insight: MetaInsight
) {
  const entityId =
    level === "account"  ? insight.account_id  ?? "" :
    level === "campaign" ? insight.campaign_id ?? "" :
    level === "adset"    ? insight.adset_id    ?? "" :
                           insight.ad_id       ?? "";

  const spend       = parseFloat(insight.spend       ?? "0");
  const impressions = parseInt(  insight.impressions  ?? "0", 10);
  const clicks      = parseInt(  insight.clicks       ?? "0", 10);
  const leads       = extractLeads(insight);
  const purchases   = extractPurchases(insight);
  const purchValue  = extractPurchaseValue(insight);

  return {
    client_id:          clientId,
    entity_type:        level,
    entity_id:          entityId,
    date:               insight.date_start,
    spend,
    impressions,
    reach:              parseInt(insight.reach ?? "0", 10),
    clicks,
    ctr:                impressions > 0 ? (clicks / impressions) * 100 : null,
    cpc:                clicks > 0 ? spend / clicks : null,
    cpm:                impressions > 0 ? (spend / impressions) * 1000 : null,
    leads,
    purchases,
    roas:               purchValue > 0 && spend > 0 ? purchValue / spend : null,
    frequency:          insight.frequency ? parseFloat(insight.frequency) : null,
    cost_per_lead:      leads > 0 ? spend / leads : null,
    cost_per_purchase:  purchases > 0 ? spend / purchases : null,
    raw_actions:        insight.actions as unknown as Record<string, unknown> ?? null,
  };
}

// ─── Monthly summary recalculation ────────────────────────────────────────────

async function recalculateMonthlySummaries(
  supabase: ReturnType<typeof createAdminSupabaseClient>,
  clientId: string
) {
  // Recalculate for the current month and the previous month
  const now  = new Date();
  const months = [
    { year: now.getFullYear(), month: now.getMonth() + 1 },
    {
      year:  now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear(),
      month: now.getMonth() === 0 ? 12 : now.getMonth(),
    },
  ];

  for (const { year, month } of months) {
    const startDate = `${year}-${String(month).padStart(2, "0")}-01`;
    const endDate   = new Date(year, month, 0).toISOString().split("T")[0]; // last day of month

    const { data: rows } = await supabase
      .from("daily_metrics")
      .select("spend, impressions, reach, clicks, leads, purchases, roas")
      .eq("client_id", clientId)
      .eq("entity_type", "account")
      .gte("date", startDate)
      .lte("date", endDate);

    if (!rows?.length) continue;

    const totals = rows.reduce(
      (acc, r) => ({
        spend:       acc.spend       + r.spend,
        impressions: acc.impressions + r.impressions,
        reach:       acc.reach       + r.reach,
        clicks:      acc.clicks      + r.clicks,
        leads:       acc.leads       + r.leads,
        purchases:   acc.purchases   + r.purchases,
        roasSum:     acc.roasSum     + (r.roas ?? 0),
        roasCount:   acc.roasCount   + (r.roas !== null ? 1 : 0),
      }),
      { spend: 0, impressions: 0, reach: 0, clicks: 0, leads: 0, purchases: 0, roasSum: 0, roasCount: 0 }
    );

    const results = totals.leads > 0 ? totals.leads : totals.purchases;

    await supabase
      .from("monthly_summaries")
      .upsert({
        client_id:       clientId,
        month,
        year,
        spend:           totals.spend,
        impressions:     totals.impressions,
        reach:           totals.reach,
        clicks:          totals.clicks,
        leads:           totals.leads,
        purchases:       totals.purchases,
        ctr:             totals.impressions > 0 ? (totals.clicks / totals.impressions) * 100 : null,
        cpc:             totals.clicks > 0 ? totals.spend / totals.clicks : null,
        cpm:             totals.impressions > 0 ? (totals.spend / totals.impressions) * 1000 : null,
        roas:            totals.roasCount > 0 ? totals.roasSum / totals.roasCount : null,
        cost_per_result: results > 0 ? totals.spend / results : null,
      },
      { onConflict: "client_id,year,month" });
  }
}
