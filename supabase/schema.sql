-- =====================================================================
-- NEXORA AI — Schéma PostgreSQL / Supabase complet (14 tables + RLS)
-- À exécuter dans Supabase SQL Editor lors du déploiement externe
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. profiles (liée à auth.users de Supabase)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. plans
CREATE TABLE IF NOT EXISTS public.plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  target_audience TEXT NOT NULL DEFAULT '',
  price_monthly_eur NUMERIC(10,2) NOT NULL DEFAULT 0,
  price_yearly_eur NUMERIC(10,2) NOT NULL DEFAULT 0,
  price_monthly_xof INTEGER NOT NULL DEFAULT 0,
  price_yearly_xof INTEGER NOT NULL DEFAULT 0,
  monthly_credits INTEGER NOT NULL DEFAULT 0,
  max_resolution TEXT NOT NULL DEFAULT '720p',
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. projects
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  aspect_ratio TEXT NOT NULL DEFAULT '9:16' CHECK (aspect_ratio IN ('9:16', '16:9', '1:1')),
  target_language TEXT NOT NULL DEFAULT 'fr',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. videos
CREATE TABLE IF NOT EXISTS public.videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  source_url TEXT,
  storage_path TEXT,
  mime_type TEXT,
  size_bytes BIGINT NOT NULL DEFAULT 0,
  duration_seconds NUMERIC(10,2) NOT NULL DEFAULT 0,
  resolution TEXT NOT NULL DEFAULT '1080p',
  aspect_ratio TEXT NOT NULL DEFAULT '9:16',
  status TEXT NOT NULL DEFAULT 'uploaded' CHECK (status IN ('uploaded', 'queued', 'processing', 'completed', 'failed')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. video_jobs
CREATE TABLE IF NOT EXISTS public.video_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  video_id UUID REFERENCES public.videos(id) ON DELETE CASCADE,
  job_type TEXT NOT NULL CHECK (job_type IN ('create', 'remix', 'autocut', 'subtitles', 'translate', 'inpaint', 'voice', 'export', 'ffprobe')),
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'completed', 'failed', 'unconfigured')),
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  credits_cost INTEGER NOT NULL DEFAULT 0,
  credits_refunded BOOLEAN NOT NULL DEFAULT FALSE,
  input_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  output_payload JSONB,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. generations
CREATE TABLE IF NOT EXISTS public.generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  job_id UUID REFERENCES public.video_jobs(id) ON DELETE SET NULL,
  kind TEXT NOT NULL CHECK (kind IN ('script', 'voice', 'subtitles', 'translation', 'remix', 'analysis', 'montage')),
  title TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'fr',
  provider TEXT NOT NULL DEFAULT 'gemini',
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  credits_used INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. subscriptions
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL REFERENCES public.plans(id),
  billing_cycle TEXT NOT NULL DEFAULT 'monthly' CHECK (billing_cycle IN ('monthly', 'yearly')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'past_due', 'canceled', 'pending_payment')),
  payment_provider TEXT,
  external_subscription_id TEXT,
  current_period_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  current_period_end TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
  cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. credit_balances
CREATE TABLE IF NOT EXISTS public.credit_balances (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  balance INTEGER NOT NULL DEFAULT 0 CHECK (balance >= 0),
  gifted_credits INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. credit_transactions
CREATE TABLE IF NOT EXISTS public.credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  idempotency_key TEXT UNIQUE,
  amount INTEGER NOT NULL,
  tx_type TEXT NOT NULL CHECK (tx_type IN ('grant', 'purchase', 'usage', 'refund', 'admin_adjustment', 'expiry')),
  description TEXT NOT NULL,
  related_job_id UUID REFERENCES public.video_jobs(id) ON DELETE SET NULL,
  balance_after INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. payments
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id TEXT REFERENCES public.plans(id),
  provider TEXT NOT NULL CHECK (provider IN ('stripe', 'orange_money', 'mobile_money')),
  amount NUMERIC(12,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'EUR',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'succeeded', 'failed', 'refunded')),
  external_ref TEXT UNIQUE,
  invoice_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. voice_profiles
CREATE TABLE IF NOT EXISTS public.voice_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'fr',
  gender TEXT NOT NULL DEFAULT 'neutral' CHECK (gender IN ('male', 'female', 'neutral')),
  provider TEXT NOT NULL DEFAULT 'gemini_tts' CHECK (provider IN ('gemini_tts', 'elevenlabs')),
  external_voice_id TEXT,
  is_cloned BOOLEAN NOT NULL DEFAULT FALSE,
  consent_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  consent_recorded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. user_settings
CREATE TABLE IF NOT EXISTS public.user_settings (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  ui_language TEXT NOT NULL DEFAULT 'fr',
  default_aspect_ratio TEXT NOT NULL DEFAULT '9:16',
  default_subtitle_style TEXT NOT NULL DEFAULT 'tiktok-cyan',
  email_notifications BOOLEAN NOT NULL DEFAULT TRUE,
  auto_save_exports BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'info' CHECK (category IN ('info', 'success', 'warning', 'error')),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. support_tickets
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  admin_reply TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index de performance
CREATE INDEX IF NOT EXISTS idx_projects_user_id ON public.projects(user_id);
CREATE INDEX IF NOT EXISTS idx_videos_user_id ON public.videos(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_video_jobs_user_status ON public.video_jobs(user_id, status);
CREATE INDEX IF NOT EXISTS idx_generations_user_kind ON public.generations(user_id, kind, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_credit_tx_user_id ON public.credit_transactions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON public.payments(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_voice_profiles_user_id ON public.voice_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_support_tickets_user_id ON public.support_tickets(user_id);

-- Fonction utilitaire administrateur
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND is_blocked = FALSE
  );
$$;

-- Activation de Row Level Security (RLS) sur toutes les tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voice_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

-- Politiques RLS : isolation stricte par utilisateur
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles FOR SELECT USING (id = auth.uid() OR public.is_admin());
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid() AND role = (SELECT role FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "plans_read_all" ON public.plans FOR SELECT USING (TRUE);
CREATE POLICY "plans_admin_write" ON public.plans FOR ALL USING (public.is_admin());

CREATE POLICY "projects_owner_all" ON public.projects FOR ALL USING (user_id = auth.uid() OR public.is_admin()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "videos_owner_all" ON public.videos FOR ALL USING (user_id = auth.uid() OR public.is_admin()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "video_jobs_owner_select" ON public.video_jobs FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "generations_owner_select" ON public.generations FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "subscriptions_owner_select" ON public.subscriptions FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "credit_balances_owner_select" ON public.credit_balances FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "credit_tx_owner_select" ON public.credit_transactions FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "payments_owner_select" ON public.payments FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "voice_profiles_owner_all" ON public.voice_profiles FOR ALL USING (user_id = auth.uid() OR public.is_admin()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "user_settings_owner_all" ON public.user_settings FOR ALL USING (user_id = auth.uid() OR public.is_admin()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "notifications_owner_all" ON public.notifications FOR ALL USING (user_id = auth.uid() OR public.is_admin()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "support_tickets_owner_all" ON public.support_tickets FOR ALL USING (user_id = auth.uid() OR public.is_admin()) WITH CHECK (user_id = auth.uid());

-- Données initiales des offres
INSERT INTO public.plans (id, name, target_audience, price_monthly_eur, price_yearly_eur, price_monthly_xof, price_yearly_xof, monthly_credits, max_resolution, features)
VALUES
  ('starter', 'STARTER', 'Créateurs débutants', 19, 15, 12500, 9800, 120, '1080p', '["Montage IA essentiel", "Sous-titres IA TikTok", "Voix IA standard", "120 crédits / mois"]'::jsonb),
  ('pro', 'PRO', 'Créateurs actifs & indépendants', 49, 39, 32000, 25500, 450, '1080p', '["Toutes les fonctions STARTER", "Viral Remix multilingue", "Éditeur timeline complet", "450 crédits / mois", "Traitement prioritaire"]'::jsonb),
  ('business', 'BUSINESS', 'Agences & marques internationales', 129, 99, 84500, 65000, 1500, '4K', '["Toutes les fonctions PRO", "Export jusqu''en 4K (selon source)", "Multi-projets & équipes", "1 500 crédits / mois", "Support prioritaire"]'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- Note : Les crédits et paiements ne doivent jamais être modifiés directement depuis le navigateur.
-- Utilisez des Edge Functions / RPC SECURITY DEFINER côté serveur pour débiter/rembourser les crédits atomiquement.
