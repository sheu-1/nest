-- ═══════════════════════════════════════════════════════════════════════════
-- NEST — ID VERIFICATION MIGRATION
-- Run this in the Supabase SQL Editor (Project → SQL Editor → New Query)
-- Safe to re-run: uses IF NOT EXISTS / OR REPLACE / DO NOTHING guards
-- ═══════════════════════════════════════════════════════════════════════════

-- 1. Add verification_status to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS verification_status TEXT DEFAULT 'unverified'
    CHECK (verification_status IN ('unverified', 'pending', 'verified', 'rejected'));

-- 2. Create id_verifications table
CREATE TABLE IF NOT EXISTS public.id_verifications (
  id                 UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id            UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  document_type      TEXT NOT NULL CHECK (document_type IN ('national_id', 'passport', 'drivers_license')),
  status             TEXT NOT NULL DEFAULT 'pending'
                       CHECK (status IN ('pending', 'verified', 'rejected')),
  extracted_name     TEXT,
  extracted_id_number TEXT,
  extracted_dob      TEXT,
  extracted_expiry   TEXT,
  rejection_reason   TEXT,
  api_credits_used   INTEGER DEFAULT 1,
  raw_response       JSONB,               -- full API payload (admin visibility only)
  created_at         TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at         TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Auto-update updated_at
CREATE OR REPLACE FUNCTION public.handle_id_verification_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_id_verification_updated ON public.id_verifications;
CREATE TRIGGER on_id_verification_updated
  BEFORE UPDATE ON public.id_verifications
  FOR EACH ROW EXECUTE PROCEDURE public.handle_id_verification_updated_at();

-- ─── ROW LEVEL SECURITY ──────────────────────────────────────────────────────
ALTER TABLE public.id_verifications ENABLE ROW LEVEL SECURITY;

-- Users can only read their own verification records
DROP POLICY IF EXISTS "Users can view own id_verifications" ON public.id_verifications;
CREATE POLICY "Users can view own id_verifications"
  ON public.id_verifications FOR SELECT
  USING (auth.uid() = user_id);

-- No direct client inserts/updates — the Edge Function uses service_role key
-- (No INSERT/UPDATE/DELETE policies for regular users)

-- ─── INDEXES ─────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_id_verifications_user_id ON public.id_verifications(user_id);
CREATE INDEX IF NOT EXISTS idx_id_verifications_status  ON public.id_verifications(status);

-- ─── REALTIME ────────────────────────────────────────────────────────────────
-- Enable Realtime on profiles so the app can subscribe to verification_status changes
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
