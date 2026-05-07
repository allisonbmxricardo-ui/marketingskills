-- ============================================================
-- 002_rls_policies.sql
-- Row Level Security: clients see only their own data.
-- Admins see everything. Server-side routes use service_role
-- which bypasses RLS entirely.
-- ============================================================

-- Enable RLS on every table
ALTER TABLE public.clients           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meta_connections  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_sets           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ads               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_metrics     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sync_logs         ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- Helper functions (SECURITY DEFINER prevents recursion)
-- ============================================================

CREATE OR REPLACE FUNCTION public.my_client_id()
RETURNS UUID
LANGUAGE SQL STABLE SECURITY DEFINER
AS $$
  SELECT client_id
  FROM   public.users
  WHERE  auth_uid = auth.uid()
  LIMIT  1;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM   public.users
    WHERE  auth_uid = auth.uid()
    AND    role = 'admin'
  );
$$;

-- ============================================================
-- clients
-- ============================================================
CREATE POLICY "clients_select" ON public.clients
  FOR SELECT
  USING (public.is_admin() OR id = public.my_client_id());

CREATE POLICY "clients_admin_write" ON public.clients
  FOR ALL
  USING (public.is_admin());

-- ============================================================
-- users
-- ============================================================
CREATE POLICY "users_select" ON public.users
  FOR SELECT
  USING (auth_uid = auth.uid() OR public.is_admin());

CREATE POLICY "users_admin_write" ON public.users
  FOR ALL
  USING (public.is_admin());

-- ============================================================
-- meta_connections
-- ============================================================
CREATE POLICY "meta_connections_select" ON public.meta_connections
  FOR SELECT
  USING (client_id = public.my_client_id() OR public.is_admin());

CREATE POLICY "meta_connections_admin_write" ON public.meta_connections
  FOR ALL
  USING (public.is_admin());

-- ============================================================
-- campaigns
-- ============================================================
CREATE POLICY "campaigns_select" ON public.campaigns
  FOR SELECT
  USING (client_id = public.my_client_id() OR public.is_admin());

CREATE POLICY "campaigns_admin_write" ON public.campaigns
  FOR ALL
  USING (public.is_admin());

-- ============================================================
-- ad_sets
-- ============================================================
CREATE POLICY "ad_sets_select" ON public.ad_sets
  FOR SELECT
  USING (client_id = public.my_client_id() OR public.is_admin());

CREATE POLICY "ad_sets_admin_write" ON public.ad_sets
  FOR ALL
  USING (public.is_admin());

-- ============================================================
-- ads
-- ============================================================
CREATE POLICY "ads_select" ON public.ads
  FOR SELECT
  USING (client_id = public.my_client_id() OR public.is_admin());

CREATE POLICY "ads_admin_write" ON public.ads
  FOR ALL
  USING (public.is_admin());

-- ============================================================
-- daily_metrics
-- ============================================================
CREATE POLICY "daily_metrics_select" ON public.daily_metrics
  FOR SELECT
  USING (client_id = public.my_client_id() OR public.is_admin());

CREATE POLICY "daily_metrics_admin_write" ON public.daily_metrics
  FOR ALL
  USING (public.is_admin());

-- ============================================================
-- monthly_summaries
-- ============================================================
CREATE POLICY "monthly_summaries_select" ON public.monthly_summaries
  FOR SELECT
  USING (client_id = public.my_client_id() OR public.is_admin());

CREATE POLICY "monthly_summaries_admin_write" ON public.monthly_summaries
  FOR ALL
  USING (public.is_admin());

-- ============================================================
-- sync_logs
-- ============================================================
CREATE POLICY "sync_logs_select" ON public.sync_logs
  FOR SELECT
  USING (client_id = public.my_client_id() OR public.is_admin());

CREATE POLICY "sync_logs_admin_write" ON public.sync_logs
  FOR ALL
  USING (public.is_admin());
