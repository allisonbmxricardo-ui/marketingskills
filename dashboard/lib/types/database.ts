// Supabase database type definitions.
// Re-generate with: npx supabase gen types typescript --project-id YOUR_PROJECT_ID

export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export type Database = {
  public: {
    Tables: {
      clients: {
        Row: {
          id: string;
          slug: string;
          name: string;
          status: "active" | "inactive" | "suspended";
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["clients"]["Row"], "id" | "created_at" | "updated_at"> & { id?: string };
        Update: Partial<Database["public"]["Tables"]["clients"]["Insert"]>;
      };
      users: {
        Row: {
          id: string;
          auth_uid: string;
          client_id: string | null;
          email: string;
          role: "admin" | "client";
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["users"]["Row"], "id" | "created_at" | "updated_at"> & { id?: string };
        Update: Partial<Database["public"]["Tables"]["users"]["Insert"]>;
      };
      meta_connections: {
        Row: {
          id: string;
          client_id: string;
          ad_account_id: string;
          access_token_enc: string;
          token_expires_at: string | null;
          scopes: string[];
          meta_user_id: string | null;
          meta_business_id: string | null;
          connected_at: string;
          last_refreshed_at: string | null;
          is_active: boolean;
        };
        Insert: Omit<Database["public"]["Tables"]["meta_connections"]["Row"], "id" | "connected_at"> & { id?: string };
        Update: Partial<Database["public"]["Tables"]["meta_connections"]["Insert"]>;
      };
      campaigns: {
        Row: {
          id: string;
          client_id: string;
          meta_campaign_id: string;
          name: string;
          status: string;
          objective: string | null;
          created_time: string | null;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["campaigns"]["Row"], "id" | "updated_at"> & { id?: string };
        Update: Partial<Database["public"]["Tables"]["campaigns"]["Insert"]>;
      };
      ad_sets: {
        Row: {
          id: string;
          campaign_id: string;
          client_id: string;
          meta_adset_id: string;
          name: string;
          status: string;
          daily_budget: number | null;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["ad_sets"]["Row"], "id" | "updated_at"> & { id?: string };
        Update: Partial<Database["public"]["Tables"]["ad_sets"]["Insert"]>;
      };
      ads: {
        Row: {
          id: string;
          ad_set_id: string;
          client_id: string;
          meta_ad_id: string;
          name: string;
          status: string;
          creative_url: string | null;
          creative_id: string | null;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["ads"]["Row"], "id" | "updated_at"> & { id?: string };
        Update: Partial<Database["public"]["Tables"]["ads"]["Insert"]>;
      };
      daily_metrics: {
        Row: {
          id: string;
          client_id: string;
          entity_type: "account" | "campaign" | "adset" | "ad";
          entity_id: string;
          date: string;
          spend: number;
          impressions: number;
          reach: number;
          clicks: number;
          ctr: number | null;
          cpc: number | null;
          cpm: number | null;
          leads: number;
          purchases: number;
          roas: number | null;
          frequency: number | null;
          cost_per_lead: number | null;
          cost_per_purchase: number | null;
          raw_actions: Json | null;
          synced_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["daily_metrics"]["Row"], "id" | "synced_at"> & { id?: string };
        Update: Partial<Database["public"]["Tables"]["daily_metrics"]["Insert"]>;
      };
      monthly_summaries: {
        Row: {
          id: string;
          client_id: string;
          month: number;
          year: number;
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
          cost_per_result: number | null;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["monthly_summaries"]["Row"], "id" | "updated_at"> & { id?: string };
        Update: Partial<Database["public"]["Tables"]["monthly_summaries"]["Insert"]>;
      };
      sync_logs: {
        Row: {
          id: string;
          client_id: string | null;
          status: "running" | "success" | "failed" | "partial";
          started_at: string;
          completed_at: string | null;
          error_message: string | null;
          records_synced: number | null;
          meta: Json | null;
        };
        Insert: Omit<Database["public"]["Tables"]["sync_logs"]["Row"], "id" | "started_at"> & { id?: string };
        Update: Partial<Database["public"]["Tables"]["sync_logs"]["Insert"]>;
      };
    };
    Functions: {
      my_client_id: { Args: Record<never, never>; Returns: string };
      is_admin: { Args: Record<never, never>; Returns: boolean };
    };
  };
};

// Convenience row types
export type Client    = Database["public"]["Tables"]["clients"]["Row"];
export type AppUser   = Database["public"]["Tables"]["users"]["Row"];
export type MetaConn  = Database["public"]["Tables"]["meta_connections"]["Row"];
export type Campaign  = Database["public"]["Tables"]["campaigns"]["Row"];
export type AdSet     = Database["public"]["Tables"]["ad_sets"]["Row"];
export type Ad        = Database["public"]["Tables"]["ads"]["Row"];
export type DailyMetric    = Database["public"]["Tables"]["daily_metrics"]["Row"];
export type MonthlySummary = Database["public"]["Tables"]["monthly_summaries"]["Row"];
export type SyncLog        = Database["public"]["Tables"]["sync_logs"]["Row"];
