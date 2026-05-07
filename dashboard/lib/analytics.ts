// Server-side analytics calculations for dashboard KPIs.
// All functions are pure and fully unit-testable.

import type { MonthlySummary } from "@/lib/types/database";

export interface MonthMetrics {
  spend: number;
  impressions: number;
  reach: number;
  clicks: number;
  leads: number;
  purchases: number;
  ctr: number | null;
  cpc: number | null;
  cpm: number | null;
  roas: number | null;
  costPerResult: number | null;
}

export interface KpiComparison {
  current: number | null;
  previous: number | null;
  momChange: number | null;       // month-over-month % change
  threeMonthAvg: number | null;
  vsThreeMonthAvg: number | null; // % vs 3-month average
  trend: "up" | "down" | "flat" | "na";
}

// Safe division — returns null if denominator is 0 or null.
export function safeDivide(numerator: number, denominator: number | null): number | null {
  if (!denominator || denominator === 0) return null;
  return numerator / denominator;
}

// Percentage change from previous to current.
// Returns null if previous is 0 or null.
export function pctChange(current: number, previous: number | null): number | null {
  if (previous === null || previous === 0) return null;
  return ((current - previous) / previous) * 100;
}

// Determine trend direction given a percentage change.
export function trendDirection(change: number | null): "up" | "down" | "flat" | "na" {
  if (change === null) return "na";
  if (change > 0.5)  return "up";
  if (change < -0.5) return "down";
  return "flat";
}

// Format a number as currency ($1,234.56).
export function formatCurrency(value: number | null, decimals = 2): string {
  if (value === null) return "N/A";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

// Format a percentage (2.07 → "2.07%").
export function formatPct(value: number | null, decimals = 2): string {
  if (value === null) return "N/A";
  return `${value.toFixed(decimals)}%`;
}

// Format a ROAS multiplier (3.12 → "3.12×").
export function formatMultiplier(value: number | null, decimals = 2): string {
  if (value === null) return "N/A";
  return `${value.toFixed(decimals)}×`;
}

// Format a change badge ("+12.3%" or "-5.1%").
export function formatChange(change: number | null): string {
  if (change === null) return "N/A";
  const sign = change >= 0 ? "+" : "";
  return `${sign}${change.toFixed(1)}%`;
}

// Compute derived metrics from raw totals.
export function deriveMetrics(totals: {
  spend: number;
  impressions: number;
  clicks: number;
  leads: number;
  purchases: number;
  purchaseValue?: number;
}): Pick<MonthMetrics, "ctr" | "cpc" | "cpm" | "roas" | "costPerResult"> {
  const { spend, impressions, clicks, leads, purchases, purchaseValue } = totals;
  return {
    ctr:            safeDivide(clicks,         impressions) ? (clicks / impressions) * 100 : null,
    cpc:            safeDivide(spend,           clicks),
    cpm:            impressions > 0 ? (spend / impressions) * 1000 : null,
    roas:           purchaseValue != null ? safeDivide(purchaseValue, spend) : null,
    costPerResult:  safeDivide(spend, leads > 0 ? leads : purchases > 0 ? purchases : null),
  };
}

// Build a full KPI comparison for a single metric.
export function buildComparison(
  current: number | null,
  previous: number | null,
  threeMonthHistory: (number | null)[]   // previous 3 complete months, oldest → newest
): KpiComparison {
  const validHistory = threeMonthHistory.filter((v): v is number => v !== null);
  const threeMonthAvg =
    validHistory.length > 0
      ? validHistory.reduce((a, b) => a + b, 0) / validHistory.length
      : null;

  const momChange      = current !== null ? pctChange(current, previous) : null;
  const vsThreeMonthAvg = current !== null ? pctChange(current, threeMonthAvg) : null;

  return {
    current,
    previous,
    momChange,
    threeMonthAvg,
    vsThreeMonthAvg,
    trend: trendDirection(momChange),
  };
}

// Derive a MonthMetrics object from a MonthlySummary row.
export function summaryToMetrics(s: MonthlySummary): MonthMetrics {
  return {
    spend:         s.spend,
    impressions:   s.impressions,
    reach:         s.reach,
    clicks:        s.clicks,
    leads:         s.leads,
    purchases:     s.purchases,
    ctr:           s.ctr,
    cpc:           s.cpc,
    cpm:           s.cpm,
    roas:          s.roas,
    costPerResult: s.cost_per_result,
  };
}

// Generate auto-insight text from current month data and comparisons.
export function generateInsightText(params: {
  clientName: string;
  monthLabel: string;
  spend: number;
  reach: number;
  leadsChange: number | null;
  roas: number | null;
  threeMonthRoas: number | null;
  topCampaignName: string | null;
  topCampaignLeads: number | null;
  topCampaignCpl: number | null;
}): string {
  const {
    clientName, monthLabel, spend, reach,
    leadsChange, roas, threeMonthRoas,
    topCampaignName, topCampaignLeads, topCampaignCpl,
  } = params;

  const leadsTrend =
    leadsChange === null ? "" :
    leadsChange >= 0
      ? `Leads are up ${Math.abs(leadsChange).toFixed(1)}% vs. last month. `
      : `Leads are down ${Math.abs(leadsChange).toFixed(1)}% vs. last month. `;

  const roasNote =
    roas !== null && threeMonthRoas !== null
      ? `ROAS of ${roas.toFixed(2)}× is ${roas >= threeMonthRoas ? "above" : "below"} the 3-month average of ${threeMonthRoas.toFixed(2)}×. `
      : "";

  const topCampaignNote =
    topCampaignName
      ? `Top campaign: "${topCampaignName}" generated ${topCampaignLeads ?? 0} leads at ${topCampaignCpl !== null ? formatCurrency(topCampaignCpl) : "N/A"} per lead.`
      : "";

  return (
    `In ${monthLabel}, ${clientName} spent ${formatCurrency(spend)} reaching ${reach.toLocaleString()} people. ` +
    leadsTrend +
    roasNote +
    topCampaignNote
  ).trim();
}
