// TypeScript types for Meta Graph API responses.

export interface MetaAction {
  action_type: string;
  value: string;
}

export interface MetaInsight {
  account_id?: string;
  campaign_id?: string;
  campaign_name?: string;
  adset_id?: string;
  adset_name?: string;
  ad_id?: string;
  ad_name?: string;
  impressions: string;
  reach: string;
  clicks: string;
  spend: string;
  ctr?: string;
  cpc?: string;
  cpm?: string;
  frequency?: string;
  actions?: MetaAction[];
  action_values?: MetaAction[];
  cost_per_action_type?: MetaAction[];
  date_start: string;
  date_stop: string;
}

export interface MetaCampaign {
  id: string;
  name: string;
  status: string;
  objective?: string;
  created_time?: string;
}

export interface MetaAdSet {
  id: string;
  name: string;
  status: string;
  daily_budget?: string;
  campaign_id: string;
}

export interface MetaAd {
  id: string;
  name: string;
  status: string;
  adset_id: string;
  creative?: {
    id: string;
    thumbnail_url?: string;
    image_url?: string;
  };
}

export interface MetaAdAccount {
  id: string;         // "act_XXXXXXXX"
  name: string;
  account_status: number;
}

export interface MetaPagingCursors {
  before: string;
  after: string;
}

export interface MetaPaging {
  cursors?: MetaPagingCursors;
  next?: string;
  previous?: string;
}

export interface MetaApiResponse<T> {
  data: T[];
  paging?: MetaPaging;
  error?: MetaApiError;
}

export interface MetaApiError {
  message: string;
  type: string;
  code: number;
  fbtrace_id: string;
}

export interface MetaTokenResponse {
  access_token: string;
  token_type: string;
  expires_in?: number;
}
