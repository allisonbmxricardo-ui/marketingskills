export const META_GRAPH_VERSION = "v20.0";
export const META_GRAPH_BASE    = `https://graph.facebook.com/${META_GRAPH_VERSION}`;

export const META_OAUTH_SCOPES = [
  "ads_read",
  "ads_management",
  "business_management",
  "pages_read_engagement",
].join(",");

// Insight fields pulled at every level (account, campaign, adset, ad)
export const META_INSIGHT_FIELDS = [
  "impressions",
  "reach",
  "clicks",
  "spend",
  "ctr",
  "cpc",
  "cpm",
  "frequency",
  "actions",
  "action_values",
  "cost_per_action_type",
].join(",");

// Meta action types we care about
export const META_ACTION_LEAD     = "lead";
export const META_ACTION_PURCHASE = "purchase";
export const META_ACTION_PURCHASE_VALUE = "offsite_conversion.fb_pixel_purchase";

// How many days of history to back-fill on first Meta connection
export const BACKFILL_DAYS = 90;

// Sync retry delays in ms (exponential backoff for 429 / rate limit errors)
export const RETRY_DELAYS_MS = [5_000, 15_000, 45_000, 120_000];

// Slug validation regex
export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
