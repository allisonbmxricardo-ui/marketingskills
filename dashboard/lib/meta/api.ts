// Typed wrappers for Meta Graph API calls.
// All functions handle pagination and exponential backoff on rate limits.

import {
  META_GRAPH_BASE,
  META_INSIGHT_FIELDS,
  META_ACTION_LEAD,
  META_ACTION_PURCHASE,
  RETRY_DELAYS_MS,
} from "@/lib/constants";
import type {
  MetaInsight,
  MetaCampaign,
  MetaAdSet,
  MetaAd,
  MetaAdAccount,
  MetaApiResponse,
} from "./types";

// ─── Low-level fetch with retry ──────────────────────────────────────────────

async function metaFetch<T>(url: string, attempt = 0): Promise<T> {
  const res = await fetch(url);

  // Rate limited
  if (res.status === 429 || res.status === 503) {
    if (attempt >= RETRY_DELAYS_MS.length) {
      throw new Error(`Meta API rate limit exceeded after ${attempt} retries`);
    }
    await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt]));
    return metaFetch<T>(url, attempt + 1);
  }

  const data = await res.json() as T & { error?: { message: string; code: number } };

  if (!res.ok || (data as { error?: { message: string } }).error) {
    const err = (data as { error?: { message: string; code: number } }).error;
    // Retry on transient errors (code 1, 2, 4, 17 are rate/server errors)
    if (err && [1, 2, 4, 17].includes(err.code) && attempt < RETRY_DELAYS_MS.length) {
      await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt]));
      return metaFetch<T>(url, attempt + 1);
    }
    throw new Error(err?.message ?? `Meta API error: HTTP ${res.status}`);
  }

  return data;
}

// Follow pagination cursors and collect all results.
async function fetchAllPages<T>(initialUrl: string): Promise<T[]> {
  const results: T[] = [];
  let url: string | null = initialUrl;

  while (url) {
    const response = await metaFetch<MetaApiResponse<T>>(url);
    results.push(...response.data);
    url = response.paging?.next ?? null;
  }

  return results;
}

// ─── Public API functions ─────────────────────────────────────────────────────

export async function fetchAdAccounts(token: string): Promise<MetaAdAccount[]> {
  const url = `${META_GRAPH_BASE}/me/adaccounts?fields=id,name,account_status&access_token=${token}`;
  return fetchAllPages<MetaAdAccount>(url);
}

// Fetch insights for a date range (YYYY-MM-DD format).
export async function fetchAccountInsights(
  adAccountId: string,
  token: string,
  datePreset = "yesterday"
): Promise<MetaInsight[]> {
  const url =
    `${META_GRAPH_BASE}/${adAccountId}/insights` +
    `?fields=${META_INSIGHT_FIELDS}` +
    `&date_preset=${datePreset}` +
    `&level=account` +
    `&access_token=${token}`;
  return fetchAllPages<MetaInsight>(url);
}

export async function fetchCampaignInsights(
  adAccountId: string,
  token: string,
  datePreset = "yesterday"
): Promise<MetaInsight[]> {
  const url =
    `${META_GRAPH_BASE}/${adAccountId}/insights` +
    `?fields=campaign_id,campaign_name,${META_INSIGHT_FIELDS}` +
    `&date_preset=${datePreset}` +
    `&level=campaign` +
    `&access_token=${token}`;
  return fetchAllPages<MetaInsight>(url);
}

export async function fetchAdSetInsights(
  adAccountId: string,
  token: string,
  datePreset = "yesterday"
): Promise<MetaInsight[]> {
  const url =
    `${META_GRAPH_BASE}/${adAccountId}/insights` +
    `?fields=adset_id,adset_name,campaign_id,${META_INSIGHT_FIELDS}` +
    `&date_preset=${datePreset}` +
    `&level=adset` +
    `&access_token=${token}`;
  return fetchAllPages<MetaInsight>(url);
}

export async function fetchAdInsights(
  adAccountId: string,
  token: string,
  datePreset = "yesterday"
): Promise<MetaInsight[]> {
  const url =
    `${META_GRAPH_BASE}/${adAccountId}/insights` +
    `?fields=ad_id,ad_name,adset_id,${META_INSIGHT_FIELDS}` +
    `&date_preset=${datePreset}` +
    `&level=ad` +
    `&access_token=${token}`;
  return fetchAllPages<MetaInsight>(url);
}

export async function fetchCampaigns(
  adAccountId: string,
  token: string
): Promise<MetaCampaign[]> {
  const url =
    `${META_GRAPH_BASE}/${adAccountId}/campaigns` +
    `?fields=id,name,status,objective,created_time` +
    `&limit=100` +
    `&access_token=${token}`;
  return fetchAllPages<MetaCampaign>(url);
}

export async function fetchAdSets(
  adAccountId: string,
  token: string
): Promise<MetaAdSet[]> {
  const url =
    `${META_GRAPH_BASE}/${adAccountId}/adsets` +
    `?fields=id,name,status,daily_budget,campaign_id` +
    `&limit=100` +
    `&access_token=${token}`;
  return fetchAllPages<MetaAdSet>(url);
}

export async function fetchAds(
  adAccountId: string,
  token: string
): Promise<MetaAd[]> {
  const url =
    `${META_GRAPH_BASE}/${adAccountId}/ads` +
    `?fields=id,name,status,adset_id,creative{id,thumbnail_url,image_url}` +
    `&limit=100` +
    `&access_token=${token}`;
  return fetchAllPages<MetaAd>(url);
}

// ─── Action value helpers ──────────────────────────────────────────────────────

export function getActionValue(
  actions: { action_type: string; value: string }[] | undefined,
  actionType: string
): number {
  const match = actions?.find((a) => a.action_type === actionType);
  return match ? parseFloat(match.value) : 0;
}

export function extractLeads(insight: MetaInsight): number {
  return getActionValue(insight.actions, META_ACTION_LEAD);
}

export function extractPurchases(insight: MetaInsight): number {
  return getActionValue(insight.actions, META_ACTION_PURCHASE);
}

export function extractPurchaseValue(insight: MetaInsight): number {
  return getActionValue(insight.action_values, META_ACTION_PURCHASE);
}
