-- ============================================================================
-- Ivan Dale Clarion Portfolio — Supabase Schema, RLS & Storage Policies
-- Run this in the Supabase SQL Editor.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Automatically keep updated_at current on row updates
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 1. ADMIN ALLOWLIST & RBAC HELPER
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id    uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email      text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can read own allowlist row" ON public.admin_users;
CREATE POLICY "Admins can read own allowlist row"
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE user_id = auth.uid()
  );
$$;

-- ============================================================================
-- 2. PORTFOLIO PROFILE & CV (SINGLETON ROW id = 1)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.portfolio_profile (
  id              integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  full_name       text NOT NULL DEFAULT 'Ivan Dale Clarion',
  headline        text NOT NULL DEFAULT 'Practical software built to streamline how your business works.',
  subheadline     text NOT NULL DEFAULT 'Full-stack development focused on intuitive user experiences, scalable data architecture, and production-ready web software.',
  portrait_url    text NOT NULL DEFAULT '/images/ivan-portrait.png',
  cv_filename     text NOT NULL DEFAULT 'Ivan-Dale-Clarion-CV.pdf',
  cv_url          text,
  cv_storage_path text,
  cv_size         bigint,
  updated_at      timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.portfolio_profile
  ADD COLUMN IF NOT EXISTS cv_size bigint;

DROP TRIGGER IF EXISTS trg_portfolio_profile_updated_at ON public.portfolio_profile;
CREATE TRIGGER trg_portfolio_profile_updated_at
  BEFORE UPDATE ON public.portfolio_profile
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.portfolio_profile ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read portfolio_profile" ON public.portfolio_profile;
CREATE POLICY "Public read portfolio_profile"
  ON public.portfolio_profile FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admin insert portfolio_profile" ON public.portfolio_profile;
CREATE POLICY "Admin insert portfolio_profile"
  ON public.portfolio_profile FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin update portfolio_profile" ON public.portfolio_profile;
CREATE POLICY "Admin update portfolio_profile"
  ON public.portfolio_profile FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin delete portfolio_profile" ON public.portfolio_profile;
CREATE POLICY "Admin delete portfolio_profile"
  ON public.portfolio_profile FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 3. CORE TECHNOLOGIES & STACK
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.tech_stack (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL UNIQUE CHECK (char_length(trim(name)) > 0),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tech_stack_sort
  ON public.tech_stack (sort_order ASC, created_at ASC);

ALTER TABLE public.tech_stack ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read tech_stack" ON public.tech_stack;
CREATE POLICY "Public read tech_stack"
  ON public.tech_stack FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admin insert tech_stack" ON public.tech_stack;
CREATE POLICY "Admin insert tech_stack"
  ON public.tech_stack FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin update tech_stack" ON public.tech_stack;
CREATE POLICY "Admin update tech_stack"
  ON public.tech_stack FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin delete tech_stack" ON public.tech_stack;
CREATE POLICY "Admin delete tech_stack"
  ON public.tech_stack FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 4. WORK EXPERIENCE & TRACK RECORD
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.work_experiences (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role        text NOT NULL CHECK (char_length(trim(role)) > 0),
  company     text NOT NULL CHECK (char_length(trim(company)) > 0),
  start_month text NOT NULL CHECK (start_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  end_month   text CHECK (end_month IS NULL OR end_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  is_current  boolean NOT NULL DEFAULT false,
  details     text NOT NULL CHECK (char_length(trim(details)) > 0),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_work_exp_dates CHECK (
    (is_current = true AND end_month IS NULL)
    OR (is_current = false AND end_month IS NOT NULL AND end_month >= start_month)
  )
);

CREATE INDEX IF NOT EXISTS idx_work_experiences_chronological
  ON public.work_experiences (is_current DESC, start_month DESC, created_at DESC);

DROP TRIGGER IF EXISTS trg_work_experiences_updated_at ON public.work_experiences;
CREATE TRIGGER trg_work_experiences_updated_at
  BEFORE UPDATE ON public.work_experiences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.work_experiences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read work_experiences" ON public.work_experiences;
CREATE POLICY "Public read work_experiences"
  ON public.work_experiences FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admin insert work_experiences" ON public.work_experiences;
CREATE POLICY "Admin insert work_experiences"
  ON public.work_experiences FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin update work_experiences" ON public.work_experiences;
CREATE POLICY "Admin update work_experiences"
  ON public.work_experiences FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin delete work_experiences" ON public.work_experiences;
CREATE POLICY "Admin delete work_experiences"
  ON public.work_experiences FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 5. PROFESSIONAL CERTIFICATIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.certifications (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title               text NOT NULL CHECK (char_length(trim(title)) > 0),
  issued_by           text NOT NULL CHECK (char_length(trim(issued_by)) > 0),
  issued_month        text NOT NULL CHECK (issued_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  details             text NOT NULL CHECK (char_length(trim(details)) > 0),
  icon_key            text NOT NULL DEFAULT 'cloud' CHECK (char_length(trim(icon_key)) > 0),
  show_verified_badge boolean NOT NULL DEFAULT true,
  image_url           text,
  image_storage_path  text,
  image_source        text CHECK (image_source IS NULL OR image_source IN ('image', 'pdf')),
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_certifications_issued
  ON public.certifications (issued_month DESC, created_at DESC);

DROP TRIGGER IF EXISTS trg_certifications_updated_at ON public.certifications;
CREATE TRIGGER trg_certifications_updated_at
  BEFORE UPDATE ON public.certifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.certifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read certifications" ON public.certifications;
CREATE POLICY "Public read certifications"
  ON public.certifications FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admin insert certifications" ON public.certifications;
CREATE POLICY "Admin insert certifications"
  ON public.certifications FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin update certifications" ON public.certifications;
CREATE POLICY "Admin update certifications"
  ON public.certifications FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin delete certifications" ON public.certifications;
CREATE POLICY "Admin delete certifications"
  ON public.certifications FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 6. FEATURED PROJECTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.projects (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  system_name           text NOT NULL CHECK (char_length(trim(system_name)) > 0),
  issued_month          text NOT NULL CHECK (issued_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  details               text NOT NULL CHECK (char_length(trim(details)) > 0),
  visit_url             text,
  github_url            text,
  tech_stack            text[] NOT NULL DEFAULT '{}',
  icon_key              text NOT NULL DEFAULT 'code2' CHECK (char_length(trim(icon_key)) > 0),
  snapshot_url          text,
  snapshot_storage_path text,
  snapshot_source       text CHECK (snapshot_source IS NULL OR snapshot_source IN ('auto_capture', 'upload')),
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_projects_issued
  ON public.projects (issued_month DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_projects_tech_stack_gin
  ON public.projects USING gin (tech_stack);

DROP TRIGGER IF EXISTS trg_projects_updated_at ON public.projects;
CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read projects" ON public.projects;
CREATE POLICY "Public read projects"
  ON public.projects FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admin insert projects" ON public.projects;
CREATE POLICY "Admin insert projects"
  ON public.projects FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin update projects" ON public.projects;
CREATE POLICY "Admin update projects"
  ON public.projects FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin delete projects" ON public.projects;
CREATE POLICY "Admin delete projects"
  ON public.projects FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 7. CONTACT & SOCIAL DETAILS (SINGLETON ROW id = 1)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.contact_settings (
  id            integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  contact_email text NOT NULL DEFAULT 'ivandaleclarion.dev@gmail.com',
  mobile_number text NOT NULL DEFAULT '+1 (555) 234-5678',
  linkedin_url  text NOT NULL DEFAULT 'https://linkedin.com',
  github_url    text NOT NULL DEFAULT 'https://github.com',
  facebook_url  text NOT NULL DEFAULT 'https://facebook.com',
  updated_at    timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_contact_settings_updated_at ON public.contact_settings;
CREATE TRIGGER trg_contact_settings_updated_at
  BEFORE UPDATE ON public.contact_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.contact_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read contact_settings" ON public.contact_settings;
CREATE POLICY "Public read contact_settings"
  ON public.contact_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admin insert contact_settings" ON public.contact_settings;
CREATE POLICY "Admin insert contact_settings"
  ON public.contact_settings FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin update contact_settings" ON public.contact_settings;
CREATE POLICY "Admin update contact_settings"
  ON public.contact_settings FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin delete contact_settings" ON public.contact_settings;
CREATE POLICY "Admin delete contact_settings"
  ON public.contact_settings FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 7B. EDUCATIONAL HISTORY
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.education_history (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_name   text NOT NULL CHECK (char_length(trim(school_name)) > 0),
  strand_course text NOT NULL CHECK (char_length(trim(strand_course)) > 0),
  status        text NOT NULL CHECK (status IN ('Graduated', 'Undergraduate', 'In-progress')),
  start_year    integer NOT NULL CHECK (start_year BETWEEN 1950 AND 2100),
  end_year      integer CHECK (end_year IS NULL OR end_year BETWEEN 1950 AND 2100),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_education_years CHECK (
    (status = 'In-progress' AND end_year IS NULL)
    OR (status <> 'In-progress' AND end_year IS NOT NULL AND end_year >= start_year)
  )
);

CREATE INDEX IF NOT EXISTS idx_education_history_chronological
  ON public.education_history (start_year DESC, end_year DESC NULLS FIRST, created_at DESC);

DROP TRIGGER IF EXISTS trg_education_history_updated_at ON public.education_history;
CREATE TRIGGER trg_education_history_updated_at
  BEFORE UPDATE ON public.education_history
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.education_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read education_history" ON public.education_history;
CREATE POLICY "Public read education_history"
  ON public.education_history FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admin insert education_history" ON public.education_history;
CREATE POLICY "Admin insert education_history"
  ON public.education_history FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin update education_history" ON public.education_history;
CREATE POLICY "Admin update education_history"
  ON public.education_history FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin delete education_history" ON public.education_history;
CREATE POLICY "Admin delete education_history"
  ON public.education_history FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 7C. DIGITAL BUSINESS CARD (SINGLETON ROW id = 1)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.business_card (
  id                  integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  avatar_url          text,
  avatar_storage_path text,
  job_title           text NOT NULL DEFAULT 'Full-Stack Software Engineer',
  company_name        text NOT NULL DEFAULT '',
  qr_url              text,
  updated_at          timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_business_card_updated_at ON public.business_card;
CREATE TRIGGER trg_business_card_updated_at
  BEFORE UPDATE ON public.business_card
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.business_card ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read business_card" ON public.business_card;
CREATE POLICY "Public read business_card"
  ON public.business_card FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admin insert business_card" ON public.business_card;
CREATE POLICY "Admin insert business_card"
  ON public.business_card FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin update business_card" ON public.business_card;
CREATE POLICY "Admin update business_card"
  ON public.business_card FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin delete business_card" ON public.business_card;
CREATE POLICY "Admin delete business_card"
  ON public.business_card FOR DELETE
  TO authenticated
  USING (public.is_admin());

INSERT INTO public.business_card (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 8. SUPABASE STORAGE BUCKET & RLS (CVs, CERT IMAGES, PROJECT SNAPSHOTS)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'portfolio-assets',
  'portfolio-assets',
  true,
  10485760, -- 10 MB per file
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read portfolio-assets" ON storage.objects;
CREATE POLICY "Public read portfolio-assets"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'portfolio-assets');

DROP POLICY IF EXISTS "Admin upload portfolio-assets" ON storage.objects;
CREATE POLICY "Admin upload portfolio-assets"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'portfolio-assets'
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "Admin update portfolio-assets" ON storage.objects;
CREATE POLICY "Admin update portfolio-assets"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'portfolio-assets'
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id = 'portfolio-assets'
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "Admin delete portfolio-assets" ON storage.objects;
CREATE POLICY "Admin delete portfolio-assets"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'portfolio-assets'
    AND public.is_admin()
  );

-- ============================================================================
-- 9. AUTO-LINK TRIGGER, SEED SINGLETON ROWS & LINK ADMIN USER
-- ============================================================================
CREATE OR REPLACE FUNCTION public.auto_link_admin_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF lower(NEW.email) = lower('clarion.jemino.ivan@gmail.com') THEN
    INSERT INTO public.admin_users (user_id, email)
    VALUES (NEW.id, NEW.email)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_auto_link_admin_user ON auth.users;
CREATE TRIGGER trg_auto_link_admin_user
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.auto_link_admin_user();

INSERT INTO public.portfolio_profile (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.contact_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.admin_users (user_id, email)
SELECT id, email
FROM auth.users
WHERE lower(email) = lower('clarion.jemino.ivan@gmail.com')
ON CONFLICT (user_id) DO NOTHING;
