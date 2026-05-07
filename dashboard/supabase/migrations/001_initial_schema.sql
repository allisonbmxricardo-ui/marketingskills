-- ============================================================
-- 001_initial_schema.sql
-- Run this in the Supabase SQL editor (Dashboard > SQL Editor)
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- clients
-- ============================================================
CREATE TABLE public.clients (
  id         UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug       TEXT        NOT NULL UNIQUE,
  name       TEXT        NOT NULL,
  status     TEXT        NOT NULL DEFAULT 'active'
               CHECK (status IN ('active', 'inactive', 'suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_clients_slug ON public.clients (slug);

-- ============================================================
-- users (extends Supabase auth.users)
-- ============================================================
CREATE TABLE public.users (
  id         UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  auth_uid   UUID        NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id  UUID        REFERENCES public.clients(id) ON DELETE SET NULL,
  email      TEXT        NOT NULL,
  role       TEXT        NOT NULL DEFAULT 'client'
               CHECK (role IN ('admin', 'client')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_auth_uid  ON public.users (auth_uid);
CREATE INDEX idx_users_client_id ON public.users (client_id);
CREATE INDEX idx_users_role      ON public.users (role);

-- ============================================================
-- meta_connections
-- Stores one encrypted OAuth token per client per ad account.
-- ============================================================
CREATE TABLE public.meta_connections (
  id                UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id         UUID        NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  ad_account_id     TEXT        NOT NULL,   -- "act_XXXXXXXX"
  access_token_enc  TEXT        NOT NULL,   -- AES-256-GCM ciphertext
  token_expires_at  TIMESTAMPTZ,            -- NULL = non-expiring system token
  scopes            TEXT[]      NOT NULL DEFAULT '{}',
  meta_user_id      TEXT,
  meta_business_id  TEXT,
  connected_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_refreshed_at TIMESTAMPTZ,
  is_active         BOOLEAN     NOT NULL DEFAULT TRUE,
  UNIQUE (client_id, ad_account_id)
);

CREATE INDEX idx_meta_connections_client_id ON public.meta_connections (client_id);

-- ============================================================
-- campaigns
-- ============================================================
CREATE TABLE public.campaigns (
  id               UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id        UUID        NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  meta_campaign_id TEXT        NOT NULL UNIQUE,
  name             TEXT        NOT NULL,
  status           TEXT        NOT NULL,   -- ACTIVE, PAUSED, ARCHIVED, DELETED
  objective        TEXT,
  created_time     TIMESTAMPTZ,
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_campaigns_client_id        ON public.campaigns (client_id);
CREATE INDEX idx_campaigns_meta_campaign_id ON public.campaigns (meta_campaign_id);

-- ============================================================
-- ad_sets
-- ============================================================
CREATE TABLE public.ad_sets (
  id            UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  campaign_id   UUID         NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  client_id     UUID         NOT NULL REFERENCES public.clients(id)   ON DELETE CASCADE,
  meta_adset_id TEXT         NOT NULL UNIQUE,
  name          TEXT         NOT NULL,
  status        TEXT         NOT NULL,
  daily_budget  NUMERIC(12,2),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ad_sets_campaign_id   ON public.ad_sets (campaign_id);
CREATE INDEX idx_ad_sets_client_id     ON public.ad_sets (client_id);
CREATE INDEX idx_ad_sets_meta_adset_id ON public.ad_sets (meta_adset_id);

-- ============================================================
-- ads
-- ============================================================
CREATE TABLE public.ads (
  id           UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  ad_set_id    UUID        NOT NULL REFERENCES public.ad_sets(id) ON DELETE CASCADE,
  client_id    UUID        NOT NULL REFERENCES public.clients(id)  ON DELETE CASCADE,
  meta_ad_id   TEXT        NOT NULL UNIQUE,
  name         TEXT        NOT NULL,
  status       TEXT        NOT NULL,
  creative_url TEXT,            -- thumbnail from Meta CDN
  creative_id  TEXT,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ads_ad_set_id  ON public.ads (ad_set_id);
CREATE INDEX idx_ads_client_id  ON public.ads (client_id);
CREATE INDEX idx_ads_meta_ad_id ON public.ads (meta_ad_id);

-- ============================================================
-- daily_metrics (core fact table)
-- One row per entity per date. Upserted on each sync.
-- ============================================================
CREATE TABLE public.daily_metrics (
  id                  UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id           UUID         NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  entity_type         TEXT         NOT NULL
                        CHECK (entity_type IN ('account', 'campaign', 'adset', 'ad')),
  entity_id           TEXT         NOT NULL,   -- Meta object ID
  date                DATE         NOT NULL,
  spend               NUMERIC(12,2) NOT NULL DEFAULT 0,
  impressions         INTEGER      NOT NULL DEFAULT 0,
  reach               INTEGER      NOT NULL DEFAULT 0,
  clicks              INTEGER      NOT NULL DEFAULT 0,
  ctr                 NUMERIC(8,5),
  cpc                 NUMERIC(10,4),
  cpm                 NUMERIC(10,4),
  leads               INTEGER      NOT NULL DEFAULT 0,
  purchases           INTEGER      NOT NULL DEFAULT 0,
  roas                NUMERIC(10,4),   -- action_values[purchase] / spend
  frequency           NUMERIC(8,4),
  cost_per_lead       NUMERIC(10,4),
  cost_per_purchase   NUMERIC(10,4),
  raw_actions         JSONB,           -- full Meta actions array, kept for future use
  synced_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (client_id, entity_type, entity_id, date)
);

CREATE INDEX idx_daily_metrics_client_date
  ON public.daily_metrics (client_id, date DESC);
CREATE INDEX idx_daily_metrics_entity
  ON public.daily_metrics (entity_type, entity_id, date DESC);
CREATE INDEX idx_daily_metrics_date
  ON public.daily_metrics (date DESC);

-- ============================================================
-- monthly_summaries (pre-aggregated)
-- Recalculated by the sync worker on every run.
-- ============================================================
CREATE TABLE public.monthly_summaries (
  id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id       UUID        NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  month           SMALLINT    NOT NULL CHECK (month BETWEEN 1 AND 12),
  year            SMALLINT    NOT NULL,
  spend           NUMERIC(14,2) NOT NULL DEFAULT 0,
  impressions     BIGINT      NOT NULL DEFAULT 0,
  reach           BIGINT      NOT NULL DEFAULT 0,
  clicks          BIGINT      NOT NULL DEFAULT 0,
  leads           INTEGER     NOT NULL DEFAULT 0,
  purchases       INTEGER     NOT NULL DEFAULT 0,
  ctr             NUMERIC(8,5),
  cpc             NUMERIC(10,4),
  cpm             NUMERIC(10,4),
  roas            NUMERIC(10,4),
  cost_per_result NUMERIC(10,4),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (client_id, year, month)
);

CREATE INDEX idx_monthly_summaries_client_ym
  ON public.monthly_summaries (client_id, year DESC, month DESC);

-- ============================================================
-- sync_logs
-- ============================================================
CREATE TABLE public.sync_logs (
  id             UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id      UUID        REFERENCES public.clients(id) ON DELETE SET NULL,
  status         TEXT        NOT NULL
                   CHECK (status IN ('running', 'success', 'failed', 'partial')),
  started_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at   TIMESTAMPTZ,
  error_message  TEXT,
  records_synced INTEGER,
  meta           JSONB       -- API call counts, rate limit headers, etc.
);

CREATE INDEX idx_sync_logs_client_id  ON public.sync_logs (client_id);
CREATE INDEX idx_sync_logs_started_at ON public.sync_logs (started_at DESC);
